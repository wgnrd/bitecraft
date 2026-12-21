import type { RecipeIngredient } from '$lib/types';

const NUMBER = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?\s?[¼½¾⅓⅔⅛⅜⅝⅞]?|[¼½¾⅓⅔⅛⅜⅝⅞])`;
const UNIT =
	'(?:kg|mg|g|grams?|ml|cl|dl|l|liters?|litres?|lbs?|pounds?|oz|ounces?|cups?|tbsps?|tablespoons?|tsps?|teaspoons?|pinch(?:es)?|EL|TL|Prisen?|Tassen?|Stück|Pck|Bund)';
const INGREDIENT = new RegExp(
	String.raw`^(${NUMBER}(?:\s*[-–]\s*${NUMBER})?(?:\s*${UNIT}(?=[\s.,]|$)\.?)?)\s*(.*)$`,
	'iu'
);

export const splitLines = (text: string): string[] =>
	text
		.split(/\r?\n/)
		.map((line) => line.replace(/^\s*(?:[-–—*•·▢☐□]\s*)+/u, '').trim())
		.filter(Boolean);

export const parseIngredientLine = (line: string): RecipeIngredient => {
	const [, amount, name] = line.match(INGREDIENT) ?? [];
	return name ? { amount: amount.trim(), name: name.slice(0, 160) } : { amount: '', name: line.slice(0, 160) };
};

export const parseStepLine = (line: string): string =>
	line.replace(/^(?:(?:step|schritt)\s*\d+\s*[.):-]?|\d+\s*[.):](?!\d))\s*/i, '');
