<script lang="ts">
	import { tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { flip } from 'svelte/animate';
	import { fade, fly } from 'svelte/transition';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import * as Button from '$lib/components/ui/button';
	import * as Input from '$lib/components/ui/input';
	import * as Textarea from '$lib/components/ui/textarea';
	import { parseIngredientLine, parseStepLine, splitLines } from '$lib/pasteList';
	import { UNDO_DURATION } from '$lib/undo';
	import type { Recipe, RecipeIngredient, RecipeTag } from '$lib/types';

	let {
		recipe,
		onRecipeChange,
		readonly = false
	}: {
		recipe: Recipe;
		onRecipeChange: (nextRecipe: Recipe) => void;
		readonly?: boolean;
	} = $props();

	let tagDraft = $state('');
	let tagColorDraft = $state('#f7cfb0');

	const updateRecipe = (patch: Partial<Recipe>) => {
		if (readonly) {
			return;
		}

		onRecipeChange({ ...recipe, ...patch });
	};

	const photoFraming = [
		{ field: 'heroImageScale', label: 'Zoom', min: 1, max: 3, step: 0.05 },
		{ field: 'heroImagePositionX', label: 'Left to right', min: 0, max: 100, step: 1 },
		{ field: 'heroImagePositionY', label: 'Top to bottom', min: 0, max: 100, step: 1 }
	] as const;

	const updateHeroImageUrl = (value: string) => {
		updateRecipe({
			heroImageUrl: value.trim().slice(0, 2048),
			heroImageScale: 1,
			heroImagePositionX: 50,
			heroImagePositionY: 50
		});
	};

	const updateStep = (index: number, value: string) => {
		const next = [...recipe.steps];
		next[index] = value;
		updateRecipe({ steps: next });
	};

	const focusField = async (id: string) => {
		await tick();
		document.getElementById(id)?.focus();
	};

	const insertStep = (index: number) => {
		updateRecipe({ steps: recipe.steps.toSpliced(index, 0, '') });
		focusField(`step-${index}`);
	};

	const updateIngredient = (index: number, patch: Partial<RecipeIngredient>) => {
		updateRecipe({
			ingredients: recipe.ingredients.map((ingredient, ingredientIndex) =>
				ingredientIndex === index ? { ...ingredient, ...patch } : ingredient
			)
		});
	};

	const insertIngredient = (index: number) => {
		updateRecipe({ ingredients: recipe.ingredients.toSpliced(index, 0, { name: '', amount: '' }) });
		focusField(`ingredient-${index}-amount`);
	};

	const handleIngredientKeydown = (event: KeyboardEvent, index: number) => {
		if (event.key === 'Enter' && !event.isComposing) {
			event.preventDefault();
			insertIngredient(index + 1);
		}
	};

	// A pasted list fills one row per line. An empty row is reused; a filled one is kept.
	const pasteIngredients = (event: ClipboardEvent, index: number) => {
		const lines = splitLines(event.clipboardData?.getData('text/plain') ?? '');
		if (readonly || lines.length < 2) return;

		event.preventDefault();
		const { amount, name } = recipe.ingredients[index];
		const isEmpty = !amount.trim() && !name.trim();
		const start = isEmpty ? index : index + 1;
		updateRecipe({
			ingredients: recipe.ingredients.toSpliced(start, isEmpty ? 1 : 0, ...lines.map(parseIngredientLine))
		});
		focusField(`ingredient-${start + lines.length - 1}-name`);
	};

	const pasteSteps = (event: ClipboardEvent, index: number) => {
		const lines = splitLines(event.clipboardData?.getData('text/plain') ?? '');
		if (readonly || lines.length < 2) return;

		event.preventDefault();
		const isEmpty = !recipe.steps[index].trim();
		const start = isEmpty ? index : index + 1;
		updateRecipe({
			steps: recipe.steps.toSpliced(start, isEmpty ? 1 : 0, ...lines.map(parseStepLine))
		});
		focusField(`step-${start + lines.length - 1}`);
	};

	const removeItem = (field: 'ingredients' | 'steps' | 'tags', index: number) => {
		if (readonly) {
			return;
		}

		// Undo puts the item back into the current list, so later edits are kept.
		const removed: unknown = recipe[field][index];
		updateRecipe({ [field]: recipe[field].filter((_, itemIndex) => itemIndex !== index) });
		const label = { ingredients: 'Ingredient', steps: 'Step', tags: 'Tag' }[field];
		toast(`${label} removed`, {
			duration: UNDO_DURATION,
			action: {
				label: 'Undo',
				onClick: () => updateRecipe({ [field]: (recipe[field] as unknown[]).toSpliced(index, 0, removed) })
			}
		});
	};

	const moveItem = (field: 'ingredients' | 'steps', fromIndex: number, toIndex: number) => {
		if (
			fromIndex === toIndex ||
			fromIndex < 0 ||
			toIndex < 0 ||
			fromIndex >= recipe[field].length ||
			toIndex >= recipe[field].length
		) {
			return;
		}

		const next = [...recipe[field]];
		const [moved] = next.splice(fromIndex, 1);
		next.splice(toIndex, 0, moved);
		updateRecipe({ [field]: next });
	};

	const addTag = () => {
		if (readonly) {
			return;
		}

		const label = tagDraft.trim().slice(0, 32);
		if (!label) {
			return;
		}

		const nextTags: RecipeTag[] = [...recipe.tags, { label, color: tagColorDraft }];
		updateRecipe({ tags: nextTags });
		tagDraft = '';
		tagColorDraft = '#f7cfb0';
	};
</script>

<div class="space-y-6 pb-4">
	<section class="space-y-2">
		<div class="flex items-center justify-between gap-2">
			<label for="recipe-title" class="text-[0.95rem] font-medium text-stone-700">Recipe Title</label>
		</div>
		<Input.Root
			id="recipe-title"
			maxlength={120}
			disabled={readonly}
			placeholder="e.g. Creamy Tomato Gnocchi"
			class="h-14 rounded-xl border-0 bg-white px-4 font-serif text-[1.6rem] md:text-[1.6rem] text-stone-900 shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
			value={recipe.title}
			oninput={(event) => updateRecipe({ title: event.currentTarget.value.slice(0, 120) })}
		/>
	</section>

	<section class="border-b border-stone-200/70 pb-6">
		<div class="mb-3 flex items-center justify-between gap-4">
			<h2 class="text-[0.95rem] font-semibold tracking-[0.24em] text-stone-700 uppercase">Ingredients</h2>
			<button
				type="button"
				class="text-sm font-semibold tracking-[0.08em] text-amber-700 uppercase transition hover:text-amber-800"
				onclick={() => insertIngredient(recipe.ingredients.length)}
				disabled={readonly}
			>
				+ Add Row
			</button>
		</div>

		<div class="space-y-3">
			{#if recipe.ingredients.length === 0}
				<p class="rounded-2xl border border-dashed border-stone-300/80 bg-stone-50/60 px-4 py-3 text-sm text-stone-600">
					Add a row, then press Enter for the next one or paste a whole list.
				</p>
			{/if}

			<div class="space-y-2">
				{#each recipe.ingredients as ingredient, index (index)}
					<div
						class="grid grid-cols-[auto_5.75rem_minmax(0,1fr)_auto] items-center gap-2 md:grid-cols-[auto_8rem_minmax(0,1fr)_auto]"
						animate:flip={{ duration: 200 }}
						in:fly={{ y: 6, duration: 180 }}
						out:fade={{ duration: 130 }}
					>
						<div class="flex max-sm:flex-col">
							<Button.Root
								variant="ghost"
								size="icon-sm"
								disabled={readonly || index === 0}
								class="size-7 rounded-full text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 sm:size-8"
								onclick={() => moveItem('ingredients', index, index - 1)}
								aria-label={`Move ingredient ${index + 1} up`}
							>
								<ChevronUpIcon class="size-4" />
							</Button.Root>
							<Button.Root
								variant="ghost"
								size="icon-sm"
								disabled={readonly || index === recipe.ingredients.length - 1}
								class="size-7 rounded-full text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 sm:size-8"
								onclick={() => moveItem('ingredients', index, index + 1)}
								aria-label={`Move ingredient ${index + 1} down`}
							>
								<ChevronDownIcon class="size-4" />
							</Button.Root>
						</div>
						<Input.Root
							id={`ingredient-${index}-amount`}
							aria-label={`Ingredient ${index + 1} amount`}
							disabled={readonly}
							placeholder="1/2 cup"
							class="h-11 rounded-xl border-0 bg-white px-4 text-[0.95rem] shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
							maxlength={80}
							value={ingredient.amount}
							oninput={(event) => updateIngredient(index, { amount: event.currentTarget.value })}
							onkeydown={(event) => handleIngredientKeydown(event, index)}
							onpaste={(event) => pasteIngredients(event, index)}
						/>
						<Input.Root
							id={`ingredient-${index}-name`}
							aria-label={`Ingredient ${index + 1} name`}
							disabled={readonly}
							placeholder="Heirloom Tomatoes, sliced"
							class="min-w-0 h-11 rounded-xl border-0 bg-white px-4 text-[0.95rem] shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
							value={ingredient.name}
							oninput={(event) => updateIngredient(index, { name: event.currentTarget.value })}
							onkeydown={(event) => handleIngredientKeydown(event, index)}
							onpaste={(event) => pasteIngredients(event, index)}
						/>
						<div class="flex items-center justify-end md:pr-1">
							<Button.Root
								variant="ghost"
								size="icon-sm"
								disabled={readonly}
								class="size-8 rounded-full text-stone-500 hover:bg-destructive/10 hover:text-destructive sm:size-9"
								onclick={() => removeItem('ingredients', index)}
								aria-label={`Remove ingredient ${index + 1}`}
								title="Remove row"
							>
								<Trash2Icon class="size-4" />
							</Button.Root>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</section>

	<section class="border-b border-stone-200/70 pb-6">
		<div class="mb-3 flex items-center justify-between gap-4">
			<h2 class="text-[0.95rem] font-semibold tracking-[0.24em] text-stone-700 uppercase">Method</h2>
			<button
				type="button"
				class="text-sm font-semibold tracking-[0.08em] text-amber-700 uppercase transition hover:text-amber-800"
				onclick={() => insertStep(recipe.steps.length)}
				disabled={readonly}
			>
				+ Add Step
			</button>
		</div>

		<div class="space-y-3">
			{#if recipe.steps.length === 0}
				<p class="rounded-2xl border border-dashed border-stone-300/80 bg-stone-50/60 px-4 py-3 text-sm text-stone-600">
					Add a step, or add one and paste the whole method into it.
				</p>
			{/if}

			<div class="space-y-2">
				{#each recipe.steps as step, index (index)}
					<div
						class="rounded-xl bg-white px-3 py-2.5"
						animate:flip={{ duration: 200 }}
						in:fly={{ y: 6, duration: 180 }}
						out:fade={{ duration: 130 }}
					>
						<div class="flex items-start gap-2.5">
							<div class="mt-1 flex items-center gap-1.5 pl-1 text-stone-400">
								<span class="w-6 text-center text-sm font-medium text-amber-700">{String(index + 1).padStart(2, '0')}</span>
							</div>
							<Textarea.Root
								rows={2}
								id={`step-${index}`}
								aria-label={`Step ${index + 1}`}
								placeholder="Describe this step"
								disabled={readonly}
								class="min-h-12 min-w-0 flex-1 rounded-xl border-0 bg-transparent px-2 py-1 text-[1rem] leading-relaxed shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
								value={step}
								oninput={(event) => updateStep(index, event.currentTarget.value)}
								onpaste={(event) => pasteSteps(event, index)}
							/>
						</div>
						<div class="flex flex-wrap items-center justify-end gap-1">
							<Button.Root
								variant="ghost"
								size="sm"
								disabled={readonly || index === 0}
								class="h-9 rounded-full px-3 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900"
								onclick={() => moveItem('steps', index, index - 1)}
							>
								<ChevronUpIcon class="size-4" />
								Up
							</Button.Root>
							<Button.Root
								variant="ghost"
								size="sm"
								disabled={readonly || index === recipe.steps.length - 1}
								class="h-9 rounded-full px-3 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900"
								onclick={() => moveItem('steps', index, index + 1)}
							>
								<ChevronDownIcon class="size-4" />
								Down
							</Button.Root>
							<Button.Root
								variant="ghost"
								size="sm"
								disabled={readonly}
								class="h-9 rounded-full px-3 text-stone-500 hover:bg-destructive/10 hover:text-destructive"
								onclick={() => removeItem('steps', index)}
								aria-label={`Remove step ${index + 1}`}
								title="Remove"
							>
								<Trash2Icon class="size-4" />
								Delete
							</Button.Root>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</section>

	<section class="space-y-4 border-b border-stone-200/70 pb-6">
		<h2 class="text-[0.95rem] font-semibold tracking-[0.24em] text-stone-700 uppercase">Details</h2>
		<section class="space-y-2">
			<div class="flex items-center justify-between gap-2">
				<label for="recipe-description" class="text-[0.95rem] font-medium text-stone-700">Description</label>
			</div>
			<Textarea.Root
				id="recipe-description"
				maxlength={320}
				disabled={readonly}
				rows={4}
				placeholder="Tell people what makes this recipe special."
				class="min-h-24 rounded-xl border-0 bg-white px-4 py-3 text-[1rem] leading-relaxed text-stone-700 shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
				value={recipe.description}
				oninput={(event) => updateRecipe({ description: event.currentTarget.value.slice(0, 320) })}
			/>
		</section>

		<section class="grid grid-cols-3 gap-3">
			<div class="space-y-2">
				<label for="servings" class="text-[0.95rem] font-medium text-stone-700">Servings</label>
				<Input.Root
					id="servings"
					disabled={readonly}
					placeholder="4-6"
					class="h-11 rounded-xl border-0 bg-white px-4 text-[1rem] shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
					maxlength={40}
					value={recipe.servings}
					oninput={(event) => updateRecipe({ servings: event.currentTarget.value })}
				/>
			</div>
			<div class="space-y-2">
				<label for="prep-time" class="text-[0.95rem] font-medium text-stone-700">Prep Time</label>
				<Input.Root
					id="prep-time"
					disabled={readonly}
					placeholder="20 min"
					class="h-11 rounded-xl border-0 bg-white px-4 text-[1rem] shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
					maxlength={40}
					value={recipe.prepTime}
					oninput={(event) => updateRecipe({ prepTime: event.currentTarget.value })}
				/>
			</div>
			<div class="space-y-2">
				<label for="cook-time" class="text-[0.95rem] font-medium text-stone-700">Cook Time</label>
				<Input.Root
					id="cook-time"
					disabled={readonly}
					placeholder="1 hour"
					class="h-11 rounded-xl border-0 bg-white px-4 text-[1rem] shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
					maxlength={40}
					value={recipe.cookTime}
					oninput={(event) => updateRecipe({ cookTime: event.currentTarget.value })}
				/>
			</div>
		</section>

		<section class="space-y-2">
			<div class="flex items-center justify-between gap-4">
				<label for="recipe-tag" class="text-[0.95rem] font-medium text-stone-700">Card Tags</label>
				<button
					type="button"
					class="text-sm font-semibold tracking-[0.08em] text-amber-700 uppercase transition hover:text-amber-800"
					onclick={addTag}
					disabled={readonly || !tagDraft.trim()}
				>
					+ Add Tag
				</button>
			</div>
			<div class="grid grid-cols-[minmax(0,1fr)_5rem] gap-2">
				<Input.Root
					id="recipe-tag"
					maxlength={32}
					disabled={readonly}
					placeholder="e.g. Seasonal"
					class="h-11 rounded-xl border-0 bg-white px-4 text-[1rem] shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
					bind:value={tagDraft}
					onkeydown={(event) => {
						if (event.key === 'Enter') {
							event.preventDefault();
							addTag();
						}
					}}
				/>
				<input
					id="recipe-tag-color"
					type="color"
					disabled={readonly}
					bind:value={tagColorDraft}
					class="h-11 w-full rounded-xl border-0 bg-white p-1.5 shadow-none"
				/>
			</div>
			{#if recipe.tags.length > 0}
				<div class="flex flex-wrap gap-2">
					{#each recipe.tags as tag, index (index)}
						<div
							class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium"
							style={`background:${tag.color}; color:${/^#(?:f|F){6}$/.test(tag.color) ? '#1f1a17' : 'inherit'};`}
						>
							<span>{tag.label}</span>
							<button
								type="button"
								class="inline-flex size-5 items-center justify-center rounded-full bg-black/10 text-current"
								aria-label={`Remove tag ${tag.label}`}
								onclick={() => removeItem('tags', index)}
							>
								×
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</section>

	<section class="space-y-4">
		<h2 class="text-[0.95rem] font-semibold tracking-[0.24em] text-stone-700 uppercase">Photo</h2>
		<div class="space-y-2">
			<div class="flex items-center justify-between rounded-xl bg-white px-4 py-3">
				<div>
					<p class="text-[1rem] font-medium text-stone-800">Show Hero Image</p>
					<p class="text-sm text-stone-500">Display the image panel on the final card.</p>
				</div>
				<label class="relative inline-flex cursor-pointer items-center">
					<input
						type="checkbox"
						class="peer sr-only"
						checked={recipe.showHeroImage}
						disabled={readonly}
						onchange={(event) =>
							updateRecipe({ showHeroImage: (event.currentTarget as HTMLInputElement).checked })}
					/>
					<span class="h-7 w-12 rounded-full bg-stone-300 transition peer-checked:bg-stone-900"></span>
					<span class="absolute left-1 size-5 rounded-full bg-white transition peer-checked:translate-x-5"></span>
				</label>
			</div>

			{#if recipe.showHeroImage}
				<div class="space-y-2 pt-2">
					<div class="flex items-center justify-between gap-2">
						<label for="recipe-hero-image" class="text-[0.95rem] font-medium text-stone-700">Hero image URL</label>
						<p class="text-xs text-stone-500">{recipe.heroImageUrl.length}/2048</p>
					</div>
					<Input.Root
						id="recipe-hero-image"
						type="url"
						maxlength={2048}
						disabled={readonly}
						placeholder="https://images.example.com/your-dish.jpg"
						class="h-11 rounded-xl border-0 bg-white px-4 text-[1rem] shadow-none transition focus-visible:border-amber-300 focus-visible:ring-amber-200/70"
						value={recipe.heroImageUrl}
						oninput={(event) => updateHeroImageUrl(event.currentTarget.value)}
					/>
					<p class="text-sm leading-6 text-stone-600">
						Optional. Paste a direct link to an image. The card has no photo area until you do.
					</p>
					{#if recipe.heroImageUrl}
						<div class="grid gap-x-6 gap-y-2 pt-2 sm:grid-cols-3">
							{#each photoFraming as { field, label, min, max, step } (field)}
								<label class="text-[0.95rem] font-medium text-stone-700">
									{label}
									<input
										type="range"
										{min}
										{max}
										{step}
										disabled={readonly}
										class="block h-11 w-full accent-stone-950"
										value={recipe[field]}
										oninput={(event) =>
											updateRecipe({ [field]: event.currentTarget.valueAsNumber })}
									/>
								</label>
							{/each}
						</div>
						<p class="text-sm leading-6 text-stone-600">
							Zoom in to move the photo in both directions. You can also drag it in the preview.
						</p>
					{/if}
				</div>
			{/if}
		</div>
	</section>
</div>
