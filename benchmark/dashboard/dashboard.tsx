import {Buffer} from 'node:buffer';
import {performance} from 'node:perf_hooks';
import process from 'node:process';
import {setImmediate, setTimeout} from 'node:timers/promises';
import {setFlagsFromString} from 'node:v8';
import {runInNewContext} from 'node:vm';
import React from 'react';
import {Box, Text, renderToString} from '../../src/index.js';
import logUpdate from '../../src/log-update.js';
import createStdout from '../../test/helpers/create-stdout.js';

// Run with: npm run benchmark -- benchmark/dashboard/dashboard.ts
// The dashboard renders 600 detail rows in one text block, and the terminal
// only shows the last 12 rows. The budgets are the ones from the report:
// 4 KB per frame, 12 ms median / 16 ms p95, and 110 MB retained heap.

setFlagsFromString('--expose-gc');
const gc = runInNewContext('gc') as () => void;

const words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do';
const row = (index: number, suffix = '') =>
	`\u{1B}[3${index % 7}mRow ${index}: ${words} ${words}${suffix}\u{1B}[39m`;
const baseRows = Array.from({length: 599}, (_, index) => row(index));

const view = (frame: number) => (
	<Box width={60}>
		<Text>{[...baseRows, row(599, ` ${frame}`)].join('\n')}</Text>
	</Box>
);

const settledHeap = async (): Promise<number> => {
	for (let attempt = 0; attempt < 3; attempt++) {
		// eslint-disable-next-line no-await-in-loop
		await setTimeout(10);
		gc();
	}

	return process.memoryUsage().heapUsed;
};

const renderTimes: number[] = [];
for (let frame = 0; frame < 50; frame++) {
	renderToString(view(-1 - frame));
}

for (let frame = 0; frame < 60; frame++) {
	const start = performance.now();
	renderToString(view(frame));
	renderTimes.push(performance.now() - start);
}

renderTimes.sort((a, b) => a - b);
const median = renderTimes[Math.floor(renderTimes.length / 2)]!;
const p95 = renderTimes[Math.floor(renderTimes.length * 0.95)]!;

const stdout = createStdout(60);
stdout.rows = 12;
const update = logUpdate.create(stdout, {showCursor: false});
update(renderToString(view(0)));
const initialWrites = stdout.getWrites().length;
const updateTimes: number[] = [];

for (let frame = 0; frame < 41; frame++) {
	const start = performance.now();
	update(renderToString(view(frame + 1)));
	updateTimes.push(performance.now() - start);
}

updateTimes.sort((a, b) => a - b);
const bytesPerFrame =
	stdout
		.getWrites()
		.slice(initialWrites)
		.reduce((sum, write) => sum + Buffer.byteLength(write), 0) / 41;

const baseline = await settledHeap();
for (let frame = 0; frame < 600; frame++) {
	renderToString(view(frame));
	// eslint-disable-next-line no-await-in-loop
	await setImmediate();
}

const retainedMegabytes = ((await settledHeap()) - baseline) / 1024 / 1024;

console.log(
	`render: ${median.toFixed(2)} ms/frame median, ${p95.toFixed(2)} ms p95 ` +
		'(budget 12 / 16)',
);
console.log(
	`writes: ${bytesPerFrame.toFixed(0)} bytes/frame ` +
		`(budget 4096), ${updateTimes[Math.floor(updateTimes.length / 2)]!.toFixed(2)} ms/frame median`,
);
console.log(
	`memory: ${retainedMegabytes.toFixed(1)} MB retained after 600 frames ` +
		'(budget 110)',
);
