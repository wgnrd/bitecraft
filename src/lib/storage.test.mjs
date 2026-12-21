import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeRecipe } from './storage.ts';

test('recipes saved with numeric quantities still open', () => {
	const recipe = normalizeRecipe({
		title: 'Old draft',
		servings: 4,
		prepMinutes: 15,
		cookMinutes: null,
		ingredients: [
			{ name: 'Chicken', amount: 1.5, unit: 'lb' },
			{ name: 'Garlic', amount: 4, unit: '' },
			{ name: 'Salt', amount: null, unit: '' }
		]
	});

	assert.equal(recipe.servings, '4');
	assert.equal(recipe.prepTime, '15');
	assert.equal(recipe.cookTime, '');
	assert.deepEqual(recipe.ingredients, [
		{ name: 'Chicken', amount: '1.5 lb' },
		{ name: 'Garlic', amount: '4' },
		{ name: 'Salt', amount: '' }
	]);
});

test('typed quantities survive a save and load unchanged', () => {
	const typed = {
		servings: '4-6',
		prepTime: '1 hour',
		cookTime: '20-30',
		ingredients: [
			{ name: 'Flour', amount: '1/2 cup' },
			{ name: '', amount: '1.5 cups' }
		]
	};
	const recipe = normalizeRecipe(JSON.parse(JSON.stringify(typed)));

	for (const field of Object.keys(typed)) {
		assert.deepEqual(recipe[field], typed[field]);
	}
});
