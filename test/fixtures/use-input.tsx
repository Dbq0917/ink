import process from 'node:process';
import React from 'react';
import {render, useInput, useApp} from '../../src/index.js';

function UserInput({test}: {readonly test: string | undefined}) {
	const {exit} = useApp();
	const rapidDownArrowCountRef = React.useRef(0);
	const splitArrowTextRef = React.useRef('');
	const splitUpArrowCountRef = React.useRef(0);

	React.useEffect(() => {
		if (test === 'splitArrowAcrossFlush') {
			// Fail the run if the slow suffix has not been reconciled in time.
			const timer = setTimeout(() => {
				throw new Error(
					`Expected an up arrow with no text, got ${splitUpArrowCountRef.current} arrows and text ${JSON.stringify(splitArrowTextRef.current)}`,
				);
			}, 6000);

			return () => {
				clearTimeout(timer);
			};
		}

		if (test !== 'rapidArrowsEnter') {
			return;
		}

		const timeout = setTimeout(() => {
			throw new Error(
				`Expected 3 down arrows and enter, received ${rapidDownArrowCountRef.current} down arrow events`,
			);
		}, 6000);

		return () => {
			clearTimeout(timeout);
		};
	}, [test]);

	useInput((input, key) => {
		if (test === 'splitArrowAcrossFlush') {
			if (!key.upArrow) {
				if (input !== '') {
					splitArrowTextRef.current += input;
					throw new Error(
						`Arrow fragments leaked as text: ${JSON.stringify(input)}`,
					);
				}

				return;
			}

			splitUpArrowCountRef.current += 1;
			if (
				splitUpArrowCountRef.current === 2 &&
				splitArrowTextRef.current === ''
			) {
				exit();
			}

			return;
		}

		if (test === 'ctrlSpace' && input === ' ' && key.ctrl && !key.meta) {
			exit();
			return;
		}

		if (test === 'ctrlPunctuation' && input === '_' && key.ctrl && !key.meta) {
			exit();
			return;
		}

		if (test === 'rapidArrowsEnter') {
			if (key.downArrow) {
				rapidDownArrowCountRef.current++;
				return;
			}

			if (key.return) {
				if (rapidDownArrowCountRef.current === 3) {
					exit();
					return;
				}

				throw new Error(
					`Expected enter after 3 down arrows, received ${rapidDownArrowCountRef.current}`,
				);
			}

			throw new Error('Expected only down arrows and enter');
		}

		if (test === 'lowercase' && input === 'q') {
			exit();
			return;
		}

		if (test === 'uppercase' && input === 'Q' && key.shift) {
			exit();
			return;
		}

		if (test === 'uppercase' && input === '\r' && !key.shift) {
			exit();
			return;
		}

		if (test === 'batchedReturns' && input === '\r' && key.return) {
			exit();
			return;
		}

		if (test === 'pastedCarriageReturn' && input === '\rtest') {
			exit();
			return;
		}

		if (test === 'pastedTab' && input === '\ttest') {
			exit();
			return;
		}

		if (test === 'bracketedPaste' && input === 'hello') {
			exit();
			return;
		}

		if (test === 'escape' && key.escape) {
			exit();
			return;
		}

		if (test === 'escapeNoMeta' && key.escape && !key.meta) {
			exit();
			return;
		}

		if (test === 'ctrl' && input === 'f' && key.ctrl) {
			exit();
			return;
		}

		if (test === 'meta' && input === 'm' && key.meta) {
			exit();
			return;
		}

		if (test === 'ctrlMeta' && input === 'b' && key.ctrl && key.meta) {
			exit();
			return;
		}

		if (test === 'metaBackspace' && input === '' && key.meta && key.backspace) {
			exit();
			return;
		}

		if (test === 'escapeBracketPrefix') {
			// A flushed, incomplete CSI prefix (`ESC[`) must not deliver text.
			// The fixture exits on its own timer instead of relying on input.
			if (input !== '' || key.meta) {
				throw new Error(
					`Expected no text from ESC[, got ${JSON.stringify(input)}`,
				);
			}

			return;
		}

		if (test === 'metaUpperO') {
			// `ESC O` is an incomplete SS3 function-key prefix, not Meta+O.
			if (input !== '' || key.meta) {
				throw new Error(
					`Expected no text from ESC O, got ${JSON.stringify(input)}`,
				);
			}

			return;
		}

		if (test === 'upArrow' && key.upArrow && !key.meta) {
			exit();
			return;
		}

		if (test === 'downArrow' && key.downArrow && !key.meta) {
			exit();
			return;
		}

		if (test === 'leftArrow' && key.leftArrow && !key.meta) {
			exit();
			return;
		}

		if (test === 'rightArrow' && key.rightArrow && !key.meta) {
			exit();
			return;
		}

		if (test === 'upArrowMeta' && key.upArrow && key.meta) {
			exit();
			return;
		}

		if (test === 'downArrowMeta' && key.downArrow && key.meta) {
			exit();
			return;
		}

		if (test === 'leftArrowMeta' && key.leftArrow && key.meta) {
			exit();
			return;
		}

		if (test === 'rightArrowMeta' && key.rightArrow && key.meta) {
			exit();
			return;
		}

		if (test === 'upArrowCtrl' && key.upArrow && key.ctrl) {
			exit();
			return;
		}

		if (test === 'downArrowCtrl' && key.downArrow && key.ctrl) {
			exit();
			return;
		}

		if (test === 'leftArrowCtrl' && key.leftArrow && key.ctrl) {
			exit();
			return;
		}

		if (test === 'rightArrowCtrl' && key.rightArrow && key.ctrl) {
			exit();
			return;
		}

		if (test === 'pageDown' && key.pageDown && !key.meta) {
			exit();
			return;
		}

		if (test === 'pageUp' && key.pageUp && !key.meta) {
			exit();
			return;
		}

		if (test === 'home' && key.home && !key.meta) {
			exit();
			return;
		}

		if (test === 'end' && key.end && !key.meta) {
			exit();
			return;
		}

		if (test === 'tab' && input === '' && key.tab && !key.ctrl) {
			exit();
			return;
		}

		if (test === 'shiftTab' && input === '' && key.tab && key.shift) {
			exit();
			return;
		}

		if (
			test === 'metaTab' &&
			input === '' &&
			key.tab &&
			key.meta &&
			!key.ctrl
		) {
			exit();
			return;
		}

		if (test === 'backspace' && input === '' && key.backspace) {
			exit();
			return;
		}

		if (test === 'delete' && input === '' && key.delete) {
			exit();
			return;
		}

		if (test === 'remove' && input === '' && key.delete) {
			exit();
			return;
		}

		if (test === 'returnMeta' && key.return && key.meta) {
			exit();
			return;
		}

		if (test === 'ctrlF1' && input === '' && key.ctrl) {
			exit();
			return;
		}

		if (test === 'unmappedCtrlSequence' && input === 'q') {
			exit();
			return;
		}

		throw new Error('Crash');
	});

	React.useEffect(() => {
		process.stdout.write('__READY__');

		// These cases deliver no input by design, so they cannot exit from the
		// input handler. Leave enough time for the pending-flush timer to fire.
		if (test !== 'escapeBracketPrefix' && test !== 'metaUpperO') {
			return;
		}

		const timer = setTimeout(exit, 300);
		return () => {
			clearTimeout(timer);
		};
	}, [exit, test]);

	return null;
}

const app = render(<UserInput test={process.argv[2]} />);

await app.waitUntilExit();
console.log('exited');
