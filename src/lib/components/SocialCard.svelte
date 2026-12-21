<script lang="ts">
	import { formatTime, themeStyles } from '$lib/cardStyle';
	import type { SocialFormat } from '$lib/socialImage';
	import type { Recipe } from '$lib/types';
	import { cn } from '$lib/utils';

	let { recipe, format }: { recipe: Recipe; format: SocialFormat } = $props();

	const cardTheme = $derived(themeStyles[recipe.theme]);
	const hasPhoto = $derived(recipe.showHeroImage && Boolean(recipe.heroImageUrl));
	const isStory = $derived(format === 'story');
	const ingredients = $derived(recipe.ingredients.filter(({ amount, name }) => amount.trim() || name.trim()));
	const steps = $derived(recipe.steps.filter((step) => step.trim()));
	const facts = $derived(
		[
			['Servings', recipe.servings],
			['Prep time', recipe.prepTime && formatTime(recipe.prepTime)],
			['Cook time', recipe.cookTime && formatTime(recipe.cookTime)]
		].filter(([, value]) => value)
	);
</script>

<!-- Sizes are in em, so socialImage.ts can fit any recipe by changing one font size. -->
<div
	class={cn('flex w-[1080px] flex-col overflow-hidden border-0', isStory ? 'h-[1920px]' : 'h-[1080px]', cardTheme.paper)}
>
	{#if hasPhoto}
		<div class={cn('relative w-full shrink-0 overflow-hidden', isStory ? 'h-[640px]' : 'h-[560px]')}>
			<img
				src={recipe.heroImageUrl}
				alt=""
				class="absolute inset-0 block h-full w-full object-cover"
				style={`object-position: ${recipe.heroImagePositionX}% ${recipe.heroImagePositionY}%; transform: scale(${recipe.heroImageScale}); transform-origin: ${recipe.heroImagePositionX}% ${recipe.heroImagePositionY}%;`}
			/>
		</div>
	{/if}
	<!-- Instagram covers the top and bottom 250px of a story with its own controls. -->
	<div
		data-social-content
		class={cn(
			'flex min-h-0 flex-1 flex-col',
			isStory ? 'mx-[72px] mb-[250px]' : 'mx-[80px] mb-[72px]',
			hasPhoto ? 'mt-[56px]' : isStory ? 'mt-[250px]' : 'mt-[80px]'
		)}
	>
		<p class={cn('shrink-0 text-[2.5em] leading-[1] text-balance', cardTheme.title)}>
			{recipe.title || 'Untitled recipe'}
		</p>
		{#if recipe.description && !isStory}
			<p class={cn('mt-[1em] shrink-0 border-0 text-[1em] leading-[1.45] text-pretty', cardTheme.description)}>
				{recipe.description}
			</p>
		{/if}
		{#if facts.length > 0}
			<div class={cn('flex shrink-0 gap-[2.2em]', isStory ? 'mt-[1.1em]' : 'mt-auto pt-[1.2em]')}>
				{#each facts as [label, value] (label)}
					<div>
						<p class={cn('text-[0.72em] font-medium', cardTheme.label)}>{label}</p>
						<p class={cn('text-[1.15em] font-semibold', cardTheme.meta)}>{value}</p>
					</div>
				{/each}
			</div>
		{/if}
		{#if isStory}
			<div class="mt-[1.4em] flex shrink-0 gap-[1.8em]">
				{#if ingredients.length > 0}
					<ul class="min-w-0 flex-1 space-y-[0.45em]">
						{#each ingredients as ingredient, index (index)}
							<li class={cn('flex gap-[0.6em] text-[1em] leading-[1.35]', cardTheme.text)}>
								<span class={cn('mt-[0.52em] size-[0.35em] shrink-0 rounded-full', cardTheme.bullet)}></span>
								<span class="min-w-0">{[ingredient.amount, ingredient.name].filter(Boolean).join(' ')}</span>
							</li>
						{/each}
					</ul>
				{/if}
				{#if steps.length > 0}
					<ol data-social-method class="min-w-0 flex-[1.3] space-y-[0.6em]">
						{#each steps as step, index (index)}
							<li class={cn('flex gap-[0.6em] text-[1em] leading-[1.35]', cardTheme.text)}>
								<span class={cn('font-semibold', cardTheme.stepNumber)}>{index + 1}</span>
								<span class="min-w-0">{step}</span>
							</li>
						{/each}
					</ol>
				{/if}
			</div>
		{/if}
	</div>
</div>
