export type RecipeTheme = 'classic' | 'minimal' | 'bold';

export type RecipeIngredient = {
	name: string;
	amount: string;
};

export type RecipeTag = {
	label: string;
	color: string;
};

export type Recipe = {
	title: string;
	description: string;
	tags: RecipeTag[];
	showHeroImage: boolean;
	heroImageUrl: string;
	heroImageScale: number;
	heroImagePositionX: number;
	heroImagePositionY: number;
	servings: string;
	prepTime: string;
	cookTime: string;
	ingredients: RecipeIngredient[];
	steps: string[];
	theme: RecipeTheme;
};

export type SavedRecipe = {
	id: string;
	name: string;
	recipe: Recipe;
	updatedAt: string;
};

export type RecipeCollection = {
	id: string;
	name: string;
	description: string;
	recipeIds: string[];
	coverRecipeId: string | null;
	updatedAt: string;
};
