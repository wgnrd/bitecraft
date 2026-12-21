import assert from 'node:assert/strict';
import test from 'node:test';
import { parseIngredientLine, parseStepLine, splitLines } from './pasteList.ts';

test('pasted ingredient lines split into amount and name', () => {
	const cases = {
		'1 1/2 cups flour': ['1 1/2 cups', 'flour'],
		'1½ tsp. salt': ['1½ tsp.', 'salt'],
		'400g spaghetti': ['400g', 'spaghetti'],
		'1,5 dl Milch': ['1,5 dl', 'Milch'],
		'2-3 EL Olivenöl': ['2-3 EL', 'Olivenöl'],
		'1 large egg': ['1', 'large egg'],
		'4 garlic cloves': ['4', 'garlic cloves'],
		'Salt and pepper': ['', 'Salt and pepper'],
		'500': ['', '500']
	};
	for (const [line, [amount, name]] of Object.entries(cases)) {
		assert.deepEqual(parseIngredientLine(line), { amount, name }, line);
	}
});

test('list markers are removed without eating quantities', () => {
	assert.deepEqual(splitLines('• 2 eggs\r\n\n- Salt\n'), ['2 eggs', 'Salt']);
	assert.equal(parseStepLine('1. Heat the oil.'), 'Heat the oil.');
	assert.equal(parseStepLine('Step 2: Stir.'), 'Stir.');
	assert.equal(parseStepLine('1.5 cups of water go in.'), '1.5 cups of water go in.');
	assert.equal(parseStepLine('10 minutes later, stir.'), '10 minutes later, stir.');
});
