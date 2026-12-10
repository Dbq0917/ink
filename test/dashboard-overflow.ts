import {Buffer} from 'node:buffer';
import test, {type TestContext} from 'node:test';
import logUpdate from '../src/log-update.js';
import createStdout from './helpers/create-stdout.js';
import {reconstructTerminalLines} from './helpers/reconstruct-terminal.js';

const rows = (count: number) =>
	Array.from(
		{length: count},
		(_, index) =>
			`${String(index + 1).padStart(4, '0')} acct-${String(index + 1).padStart(4, '0')} ${(index + 1) * 100}.00`,
	);

const frame = (detailRows: string[], totalCount: number, totalAmount: string) =>
	['对账明细', ...detailRows, `合计 ${totalCount} 条 / ${totalAmount}`].join(
		'\n',
	);

const screen = (writes: string[], viewportRows: number) =>
	reconstructTerminalLines(
		writes.join('').replaceAll('\n', '\r\n'),
		viewportRows,
	);

for (const isIncremental of [false, true]) {
	test(`tall dashboard keeps one total and the visible detail rows (incremental: ${isIncremental})`, (t: TestContext) => {
		const stdout = createStdout(60);
		stdout.rows = 12;
		const update = logUpdate.create(stdout, {
			showCursor: false,
			incremental: isIncremental,
		});
		const allRows = rows(14);

		update(frame(allRows, 14, '17367.00'));

		// The data was filtered down to six rows. The old overflowing frame must
		// not leave a second total or any of its detail rows behind.
		update(frame(allRows.slice(0, 6), 6, '6555.00'));
		t.assert.deepStrictEqual(screen(stdout.getWrites(), 12).slice(-12), [
			'对账明细',
			...allRows.slice(0, 6),
			'合计 6 条 / 6555.00',
			'',
			'',
			'',
			'',
		]);

		// Growing back past the viewport keeps the window pinned to the bottom
		// and the single total on the last row.
		update(frame(allRows, 14, '17367.00'));
		t.assert.deepStrictEqual(screen(stdout.getWrites(), 12).slice(-12), [
			...allRows.slice(3),
			'合计 14 条 / 17367.00',
		]);
	});

	test(`tall dashboard updates only visible rows (incremental: ${isIncremental})`, (t: TestContext) => {
		const stdout = createStdout(60);
		stdout.rows = 12;
		const update = logUpdate.create(stdout, {
			showCursor: false,
			incremental: isIncremental,
		});
		const detailRows = rows(600);
		let total = 17_367;

		update(frame(detailRows, 600, total.toFixed(2)));
		const initialWrites = stdout.getWrites().length;

		for (let tick = 0; tick < 41; tick++) {
			const rowIndex = (tick * 17) % 600;
			detailRows[rowIndex] = `${detailRows[rowIndex]} ${tick}`;
			total += 1;
			update(frame(detailRows, 600, total.toFixed(2)));
		}

		const updateBytes = stdout
			.getWrites()
			.slice(initialWrites)
			.reduce((sum, write) => sum + Buffer.byteLength(write), 0);
		t.assert.ok(
			updateBytes / 41 < 4096,
			`wrote ${updateBytes / 41} bytes per frame`,
		);
		t.assert.deepStrictEqual(screen(stdout.getWrites(), 12).slice(-12), [
			...detailRows.slice(-11),
			`合计 600 条 / ${total.toFixed(2)}`,
		]);
	});

	test(`tall dashboard follows height and width changes without stale rows (incremental: ${isIncremental})`, (t: TestContext) => {
		const stdout = createStdout(60);
		stdout.rows = 12;
		const update = logUpdate.create(stdout, {
			showCursor: false,
			incremental: isIncremental,
		});
		const allRows = rows(14);

		update(frame(allRows, 14, '17367.00'));
		update(frame(allRows.slice(0, 13), 13, '16123.00'));
		update(frame(allRows.slice(0, 12), 12, '14879.00'));

		t.assert.deepStrictEqual(screen(stdout.getWrites(), 12).slice(-12), [
			...allRows.slice(1, 12),
			'合计 12 条 / 14879.00',
		]);

		stdout.columns = 80;
		update(frame(allRows.slice(0, 12), 12, '14879.00'));
		stdout.columns = 40;
		update(frame(allRows.slice(0, 12), 12, '14879.00'));

		t.assert.deepStrictEqual(screen(stdout.getWrites(), 12).slice(-12), [
			...allRows.slice(1, 12),
			'合计 12 条 / 14879.00',
		]);
	});
}
