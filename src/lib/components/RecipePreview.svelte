<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import * as Badge from '$lib/components/ui/badge';
	import { formatTime, themeStyles } from '$lib/cardStyle';
	import { cn } from '$lib/utils';
	import type { Recipe } from '$lib/types';

	let {
		recipe,
		onRecipeChange,
		readonly = false
	}: {
		recipe: Recipe;
		onRecipeChange: (nextRecipe: Recipe) => void;
		readonly?: boolean;
	} = $props();

	let isDragging = $state(false);
	let dragPointerId = $state<number | null>(null);
	let dragStartX = 0;
	let dragStartY = 0;
	let dragOriginX = 50;
	let dragOriginY = 50;

	const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

	const updateRecipe = (patch: Partial<Recipe>) => {
		if (readonly) {
			return;
		}

		onRecipeChange({ ...recipe, ...patch });
	};

	const updateHeroFrame = (patch: Pick<Recipe, 'heroImageScale' | 'heroImagePositionX' | 'heroImagePositionY'>) => {
		updateRecipe(patch);
	};

	const resetDrag = () => {
		isDragging = false;
		dragPointerId = null;
	};

	const handleHeroPointerDown = (event: PointerEvent) => {
		if (readonly || !recipe.heroImageUrl || event.button !== 0) {
			return;
		}

		const currentTarget = event.currentTarget;
		if (!(currentTarget instanceof HTMLDivElement)) {
			return;
		}

		currentTarget.setPointerCapture(event.pointerId);
		isDragging = true;
		dragPointerId = event.pointerId;
		dragStartX = event.clientX;
		dragStartY = event.clientY;
		dragOriginX = recipe.heroImagePositionX;
		dragOriginY = recipe.heroImagePositionY;
	};

	const handleHeroPointerMove = (event: PointerEvent) => {
		if (!isDragging || dragPointerId !== event.pointerId) {
			return;
		}

		const currentTarget = event.currentTarget;
		if (!(currentTarget instanceof HTMLDivElement)) {
			return;
		}

		const rect = currentTarget.getBoundingClientRect();
		if (!rect.width || !rect.height) {
			return;
		}

		const sensitivity = 100 / Math.max(recipe.heroImageScale, 1);
		const nextX = clamp(
			dragOriginX - ((event.clientX - dragStartX) / rect.width) * sensitivity,
			0,
			100
		);
		const nextY = clamp(
			dragOriginY - ((event.clientY - dragStartY) / rect.height) * sensitivity,
			0,
			100
		);

		updateHeroFrame({
			heroImageScale: recipe.heroImageScale,
			heroImagePositionX: Number(nextX.toFixed(2)),
			heroImagePositionY: Number(nextY.toFixed(2))
		});
	};

	const handleHeroPointerUp = (event: PointerEvent) => {
		const currentTarget = event.currentTarget;
		if (currentTarget instanceof HTMLDivElement && dragPointerId === event.pointerId) {
			currentTarget.releasePointerCapture(event.pointerId);
		}

		resetDrag();
	};

	const cardTheme = $derived(themeStyles[recipe.theme]);
	const ingredients = $derived(
		recipe.ingredients.filter(({ amount, name }) => amount.trim() || name.trim())
	);
	const steps = $derived(recipe.steps.filter((step) => step.trim()));

	const readableTagText = (hex: string): string => {
		const normalized = hex.replace('#', '');
		if (normalized.length !== 6) return '#1f1a17';
		const r = Number.parseInt(normalized.slice(0, 2), 16);
		const g = Number.parseInt(normalized.slice(2, 4), 16);
		const b = Number.parseInt(normalized.slice(4, 6), 16);
		const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
		return luminance > 0.7 ? '#3b2a1d' : '#fff8f1';
	};
</script>

<Card.Root
	data-recipe-card="true"
	class={cn(
		'@container mx-auto w-full max-w-[800px] overflow-hidden rounded-[1.8rem] py-0 shadow-[0_22px_60px_-44px_rgba(45,30,14,0.22)] [print-color-adjust:exact] print:[zoom:0.75] print:max-w-none print:rounded-none print:border-0 print:shadow-none',
		cardTheme.paper
	)}
>
	{#if recipe.showHeroImage && recipe.heroImageUrl}
		<div
			class={cn(
				'relative aspect-[3/2] overflow-hidden bg-stone-900 touch-pan-y select-none',
				readonly ? 'cursor-default' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
			)}
			role="group"
			aria-label={readonly ? 'Hero image preview.' : 'Hero image preview. Drag to reposition.'}
			onpointerdown={handleHeroPointerDown}
			onpointermove={handleHeroPointerMove}
			onpointerup={handleHeroPointerUp}
			onpointercancel={handleHeroPointerUp}
		>
			<img
				src={recipe.heroImageUrl}
				alt={recipe.title ? `${recipe.title} hero image` : 'Recipe hero image'}
				class="absolute inset-0 block h-full w-full object-cover"
				style={`object-position: ${recipe.heroImagePositionX}% ${recipe.heroImagePositionY}%; transform: scale(${recipe.heroImageScale}); transform-origin: ${recipe.heroImagePositionX}% ${recipe.heroImagePositionY}%;`}
				draggable="false"
			/>
		</div>
	{/if}

	<div class="flex flex-col px-6 py-6 @xl:px-10 @xl:py-8 print:block print:p-0">
		<div class="flex items-center justify-between gap-3">
			<div class="flex flex-wrap gap-2">
				{#each recipe.tags as tag, index (index)}
					<Badge.Badge
						variant="outline"
						class="rounded-full border-0 px-4 py-1.5 text-[0.72rem] font-semibold tracking-[0.16em] uppercase shadow-none"
						style={`background:${tag.color}; color:${readableTagText(tag.color)};`}
					>
						{tag.label}
					</Badge.Badge>
				{/each}
			</div>
		</div>

		<div class={recipe.tags.length > 0 ? 'mt-6' : ''}>
			<Card.Title class={cn('max-w-[15ch] text-[3.2rem] leading-[0.94] @xl:text-[4.5rem]', cardTheme.title)}>
				{recipe.title || 'Untitled recipe'}
			</Card.Title>
			{#if recipe.description}
				<Card.Description class={cn('mt-6 max-w-[28rem] text-pretty border-l-2 pl-6 text-[1.05rem] leading-8 @xl:text-[1.1rem]', cardTheme.description)}>
					{recipe.description}
				</Card.Description>
			{/if}
		</div>

		<div class={cn('mt-7 grid grid-cols-3 gap-2 rounded-[1.25rem] px-3 py-4 @lg:gap-4 @lg:px-6', cardTheme.panel)}>
			<div class="rounded-[1rem] px-2">
				<p class={cn('text-[0.72rem] tracking-[0.06em] uppercase @lg:tracking-[0.22em]', cardTheme.label)}>Servings</p>
				<p class={cn('mt-1 text-xl @lg:text-3xl font-medium', cardTheme.meta)}>{recipe.servings || '-'}</p>
			</div>
			<div class="rounded-[1rem] px-2">
				<p class={cn('text-[0.72rem] tracking-[0.06em] uppercase @lg:tracking-[0.22em]', cardTheme.label)}>Prep time</p>
				<p class={cn('mt-1 text-xl @lg:text-3xl font-medium', cardTheme.meta)}>{formatTime(recipe.prepTime)}</p>
			</div>
			<div class="rounded-[1rem] px-2">
				<p class={cn('text-[0.72rem] tracking-[0.06em] uppercase @lg:tracking-[0.22em]', cardTheme.label)}>Cook time</p>
				<p class={cn('mt-1 text-xl @lg:text-3xl font-medium', cardTheme.meta)}>{formatTime(recipe.cookTime)}</p>
			</div>
		</div>

		<div class="mt-8 grid gap-8 @2xl:grid-cols-2">
			{#if ingredients.length > 0}
				<section>
					<h3 class={cn('border-b pb-3 text-[0.88rem] font-semibold tracking-[0.26em] uppercase', cardTheme.heading)}>
						Ingredients
					</h3>
					<ul class="space-y-2 pt-4">
						{#each ingredients as ingredient, index (`${ingredient.name}-${index}`)}
							<li class={cn('flex break-inside-avoid gap-3 text-lg leading-7', cardTheme.text)}>
								<span class={cn('mt-2.5 inline-block size-2 shrink-0 rounded-full', cardTheme.bullet)}></span>
								<span>{[ingredient.amount, ingredient.name].filter(Boolean).join(' ')}</span>
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			{#if steps.length > 0}
				<section>
					<h3 class={cn('border-b pb-3 text-[0.88rem] font-semibold tracking-[0.26em] uppercase', cardTheme.heading)}>
						The Method
					</h3>
					<ol class="space-y-3 pt-4">
						{#each steps as step, index (`${step}-${index}`)}
							<li class={cn('flex break-inside-avoid gap-4 text-lg leading-7', cardTheme.text)}>
								<span class={cn('font-semibold', cardTheme.stepNumber)}>{String(index + 1).padStart(2, '0')}</span>
								<span>{step}</span>
							</li>
						{/each}
					</ol>
				</section>
			{/if}
		</div>
	</div>
</Card.Root>
