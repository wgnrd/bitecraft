<script lang="ts">
	import { browser } from '$app/environment';
	import { onMount, tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import RecipeEditor from '$lib/components/RecipeEditor.svelte';
	import RecipePreview from '$lib/components/RecipePreview.svelte';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import * as Button from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Textarea from '$lib/components/ui/textarea';
	import { Toaster } from '$lib/components/ui/sonner';
	import { copyElementImageToClipboard, downloadElementImage } from '$lib/image';
	import { defaultRecipe } from '$lib/defaultRecipe';
	import { loadRecipe, normalizeRecipe, saveRecipe } from '$lib/storage';
	import { decodeSharedRecipe, encodeSharedRecipe, getSharedRecipeParam } from '$lib/share';
	import { themeOptions } from '$lib/cardStyle';
	import { downloadSocialImage, type SocialFormat } from '$lib/socialImage';
	import { UNDO_DURATION } from '$lib/undo';
	import type { Recipe } from '$lib/types';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import CopyPlusIcon from '@lucide/svelte/icons/copy-plus';
	import FileJsonIcon from '@lucide/svelte/icons/file-json';
	import LinkIcon from '@lucide/svelte/icons/link';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import PrinterIcon from '@lucide/svelte/icons/printer';
	import RectangleVerticalIcon from '@lucide/svelte/icons/rectangle-vertical';
	import SquareIcon from '@lucide/svelte/icons/square';
	import ShareIcon from '@lucide/svelte/icons/share-2';

	const cloneRecipe = (source: Recipe): Recipe => ({
		title: source.title,
		description: source.description,
		tags: source.tags.map((tag) => ({ ...tag })),
		showHeroImage: source.showHeroImage,
		heroImageUrl: source.heroImageUrl,
		heroImageScale: source.heroImageScale,
		heroImagePositionX: source.heroImagePositionX,
		heroImagePositionY: source.heroImagePositionY,
		servings: source.servings,
		prepTime: source.prepTime,
		cookTime: source.cookTime,
		ingredients: source.ingredients.map((ingredient) => ({ ...ingredient })),
		steps: [...source.steps],
		theme: source.theme
	});

	const makeDefaultRecipe = (): Recipe => cloneRecipe(defaultRecipe);
	const makeEmptyRecipe = (): Recipe => ({
		...makeDefaultRecipe(),
		title: '',
		description: '',
		servings: '',
		prepTime: '',
		cookTime: '',
		ingredients: [{ name: '', amount: '' }],
		steps: ['']
	});

	let recipe = $state<Recipe>(makeDefaultRecipe());
	let saveTimer: ReturnType<typeof setTimeout> | undefined;
	let hydrated = $state(false);

	let isResetDialogOpen = $state(false);
	let isImportDialogOpen = $state(false);
	let importJsonText = $state('');
	let importError = $state('');
	let saveStatus = $state<'' | 'saving' | 'saved' | 'failed'>('');
	let activeView = $state<'edit' | 'preview'>('edit');
	const viewScroll = { edit: 0, preview: 0 };
	let isSharedView = $state(false);
	let sharedRecipeName = $state('');

	const persistDraft = () => {
		try {
			saveRecipe(recipe);
			saveStatus = 'saved';
		} catch {
			saveStatus = 'failed';
		}
	};

	// Below xl only one column shows, so each view keeps its own scroll position.
	const showView = async (view: 'edit' | 'preview') => {
		if (view === activeView) return;
		viewScroll[activeView] = window.scrollY;
		activeView = view;
		await tick();
		window.scrollTo({ top: viewScroll[view] });
	};

	const removeSharedParamFromUrl = () => {
		const url = new URL(window.location.href);
		url.searchParams.delete(getSharedRecipeParam());
		window.history.replaceState({}, '', url);
	};

	const restoreLocalDraft = () => {
		const storedRecipe = loadRecipe();
		recipe = storedRecipe ? cloneRecipe(storedRecipe) : makeDefaultRecipe();
		isSharedView = false;
		activeView = 'edit';
		sharedRecipeName = '';
		removeSharedParamFromUrl();
		toast.success('Returned to your local draft');
	};

	const replaceDraft = (nextRecipe: Recipe, message: string) => {
		// In a shared view the draft is not on screen, so the one to restore is in storage.
		const previous = isSharedView ? (loadRecipe() ?? makeDefaultRecipe()) : cloneRecipe(recipe);
		isSharedView = false;
		activeView = 'edit';
		sharedRecipeName = '';
		removeSharedParamFromUrl();
		recipe = nextRecipe;

		// Older undos belong to the recipe that was just replaced.
		toast.dismiss();
		toast.success(message, {
			duration: UNDO_DURATION,
			action: { label: 'Undo', onClick: () => (recipe = previous) }
		});
	};

	const useSharedRecipeAsDraft = () =>
		replaceDraft(cloneRecipe(recipe), 'Shared recipe loaded into your draft');

	const startNewRecipe = async () => {
		replaceDraft(makeEmptyRecipe(), 'New recipe started');
		await tick();
		document.getElementById('recipe-title')?.focus();
	};

	onMount(async () => {
		const storedRecipe = loadRecipe();
		if (storedRecipe) {
			recipe = cloneRecipe(storedRecipe);
		}

		const sharedPayload = new URL(window.location.href).searchParams.get(getSharedRecipeParam());
		if (sharedPayload) {
			const sharedRecipe = await decodeSharedRecipe(sharedPayload);
			if (sharedRecipe) {
				recipe = cloneRecipe(sharedRecipe);
				isSharedView = true;
				activeView = 'preview';
				sharedRecipeName = sharedRecipe.title.trim() || 'Shared recipe';
			} else {
				toast.error('This share link is invalid or corrupted');
				removeSharedParamFromUrl();
			}
		}

		hydrated = true;
	});

	$effect(() => {
		if (!browser || !hydrated || isSharedView) {
			return;
		}

		// Read every field so that nested edits trigger a save too.
		JSON.stringify(recipe);
		saveStatus = 'saving';
		if (saveTimer) {
			clearTimeout(saveTimer);
		}

		saveTimer = setTimeout(persistDraft, 450);

		return () => {
			if (saveTimer) clearTimeout(saveTimer);
		};
	});

	const handleRecipeChange = (nextRecipe: Recipe) => {
		if (isSharedView) return;
		recipe = nextRecipe;
	};

	const resetRecipe = () => replaceDraft(makeDefaultRecipe(), 'Sample recipe restored');

	const openImportDialog = () => {
		importJsonText = JSON.stringify(makeDefaultRecipe(), null, 2);
		importError = '';
		isImportDialogOpen = true;
	};

	const applyImportJson = () => {
		importError = '';
		try {
			const parsed = JSON.parse(importJsonText);
			const normalized = normalizeRecipe(parsed);
			if (!normalized) {
				importError = 'This is not a recipe. Paste a JSON object with recipe fields.';
				return;
			}
			if (!normalized.title.trim() && !normalized.ingredients.length && !normalized.steps.length) {
				importError =
					'No recipe found in this JSON. It needs at least a title, ingredients or steps. Your draft is unchanged.';
				return;
			}
			isImportDialogOpen = false;
			replaceDraft(normalized, 'Recipe imported');
		} catch {
			importError = 'Could not parse JSON. Please check syntax and try again.';
		}
	};

	const copyRecipeJson = async () => {
		if (!browser || !navigator.clipboard) {
			toast.error('Clipboard is not available in this browser');
			return;
		}
		await navigator.clipboard.writeText(JSON.stringify(recipe, null, 2));
		toast.success('Recipe JSON copied');
	};

	const copyShareLink = async () => {
		if (!browser || !navigator.clipboard) {
			toast.error('Clipboard is not available in this browser');
			return;
		}

		try {
			const payload = await encodeSharedRecipe(recipe);
			const url = new URL(window.location.href);
			url.searchParams.set(getSharedRecipeParam(), payload);
			await navigator.clipboard.writeText(url.toString());
			toast.success('Share link copied');
		} catch (error) {
			const message =
				error instanceof Error ? error.message : 'This recipe is too large to share as a link.';
			toast.error(message);
		}
	};

	const exportRecipeImage = (
		exportCard: (card: HTMLElement) => Promise<void>,
		successMessage: string
	) => {
		const recipeCard = document.querySelector<HTMLElement>('[data-recipe-card="true"]');
		if (!recipeCard) {
			toast.error('Recipe preview is not available');
			return;
		}

		toast.promise(exportCard(recipeCard), {
			loading: 'Preparing image…',
			success: successMessage,
			error: (error) =>
				error instanceof Error ? error.message : 'Could not create the recipe image.'
		});
	};

	const copyRecipeImage = () =>
		exportRecipeImage(copyElementImageToClipboard, 'Recipe image copied');

	const makeFileName = (suffix = '') =>
		`${recipe.title.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'Recipe'}${suffix}.png`;

	const downloadRecipeImage = () =>
		exportRecipeImage((card) => downloadElementImage(card, makeFileName()), 'Recipe image downloaded');

	const downloadSocial = (format: SocialFormat) =>
		toast.promise(downloadSocialImage(cloneRecipe(recipe), format, makeFileName(` - ${format}`)), {
			loading: 'Preparing image…',
			success: (message) => message,
			error: (error) =>
				error instanceof Error ? error.message : 'Could not create the recipe image.'
		});
</script>

<svelte:head>
	<title>BiteCraft | Recipe Editor</title>
	<meta
		name="description"
		content="Design, save, share, and export polished recipe cards with BiteCraft."
	/>
</svelte:head>

<div class="min-h-screen bg-[#f7f1e4] text-stone-900 print:min-h-0 print:bg-white">
	<div class="flex min-h-screen flex-col px-4 pb-6 pt-3 sm:px-6 print:block print:min-h-0 print:p-0">
		<header class="print:hidden bg-[#fbf6eb]/95 px-2 py-2.5 md:px-4">
			<div class="flex items-center justify-between gap-4">
				<div>
					<p class="font-serif text-[1.75rem] leading-none font-black tracking-[-0.03em] text-stone-950">
						Bitecraft
					</p>
					<p class="mt-1 text-[0.72rem] font-semibold tracking-[0.32em] text-[#9b4d12] uppercase">
						Editor
					</p>
				</div>

				<div class="flex items-center justify-end gap-4">
					{#if !isSharedView && saveStatus}
						<p
							class="text-right text-sm text-stone-600"
							role={saveStatus === 'failed' ? 'alert' : undefined}
						>
							{#if saveStatus === 'saving'}
								Saving…
							{:else if saveStatus === 'saved'}
								Saved <span class="max-sm:sr-only">on this device</span>
							{:else}
								Not saved. Browser storage is full or blocked.
							{/if}
						</p>
					{/if}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger
							class={Button.buttonVariants({ class: 'h-11 rounded-full bg-stone-950 px-6 text-white' })}
						>
							<ShareIcon class="size-4" />
							Share
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="min-w-56">
							<DropdownMenu.Item class="min-h-11" onSelect={copyShareLink}>
								<LinkIcon />
								Copy link
							</DropdownMenu.Item>
							<DropdownMenu.Item class="min-h-11" onSelect={copyRecipeImage}>
								<CopyIcon />
								Copy image
							</DropdownMenu.Item>
							<DropdownMenu.Item class="min-h-11" onSelect={downloadRecipeImage}>
								<DownloadIcon />
								Download image
							</DropdownMenu.Item>
							<DropdownMenu.Item class="min-h-11" onSelect={() => downloadSocial('square')}>
								<SquareIcon />
								Download square post
							</DropdownMenu.Item>
							<DropdownMenu.Item class="min-h-11" onSelect={() => downloadSocial('story')}>
								<RectangleVerticalIcon />
								Download story
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Item class="min-h-11" onSelect={() => setTimeout(() => window.print())}>
								<PrinterIcon />
								Print
							</DropdownMenu.Item>
							<DropdownMenu.Item class="min-h-11" onSelect={copyRecipeJson}>
								<FileJsonIcon />
								Copy as JSON
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>
			</div>
		</header>

		{#if isSharedView}
			<div class="print:hidden mt-3 rounded-[1.25rem] border border-sky-200 bg-white/80 px-4 py-3 shadow-sm">
				<div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<p class="text-[0.72rem] font-semibold tracking-[0.26em] text-sky-700 uppercase">Shared recipe</p>
						<p class="mt-1 text-sm text-stone-700">
							Viewing "{sharedRecipeName}" from a link. Import it into your draft before saving changes.
						</p>
					</div>
					<div class="flex flex-wrap gap-2">
						<Button.Root variant="outline" class="rounded-full border-stone-300 bg-white px-5" onclick={restoreLocalDraft}>
							My draft
						</Button.Root>
						<Button.Root class="rounded-full bg-stone-950 px-5 text-white" onclick={useSharedRecipeAsDraft}>
							<CopyPlusIcon class="size-4" />
							Use as draft
						</Button.Root>
					</div>
				</div>
			</div>
		{/if}

		<div
			class="sticky top-0 z-10 -mx-4 mt-2 bg-[#f7f1e4] px-4 py-2 sm:-mx-6 sm:px-6 xl:hidden print:hidden"
			role="group"
			aria-label="View"
		>
			<div class="grid grid-cols-2 gap-1 rounded-full bg-[#ece3d3] p-1">
				{#each [['edit', 'Edit'], ['preview', 'Preview']] as const as [view, label] (view)}
					<button
						type="button"
						class="h-11 rounded-full text-sm font-semibold text-stone-700 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-amber-600 aria-pressed:bg-stone-950 aria-pressed:text-white"
						aria-pressed={activeView === view}
						onclick={() => showView(view)}
					>
						{label}
					</button>
				{/each}
			</div>
		</div>

		<section class="mt-3 grid gap-6 print:mt-0 print:block xl:grid-cols-[540px_minmax(0,1fr)]">
			<div
				class={[
					'min-w-0 print:hidden xl:border-r xl:border-stone-300/35 xl:pr-6',
					activeView !== 'edit' && 'max-xl:hidden'
				]}
			>
				<div class="pt-3 pb-5">
					<h1 class="font-serif text-4xl leading-none text-stone-950">Recipe Builder</h1>
					<p class="mt-1.5 text-lg italic text-stone-600">Crafting your next masterpiece</p>
					<div class="mt-4 flex flex-wrap gap-2">
						<Button.Root
							variant="outline"
							class="h-11 rounded-full border-0 bg-[#ece3d3] px-4 shadow-none"
							onclick={startNewRecipe}
						>
							New recipe
						</Button.Root>
						<Button.Root
							variant="outline"
							class="h-11 rounded-full border-0 bg-[#ece3d3] px-4 shadow-none"
							onclick={openImportDialog}
						>
							Import JSON
						</Button.Root>
						<Button.Root
							variant="outline"
							class="h-11 rounded-full border-0 bg-[#ece3d3] px-4 shadow-none"
							onclick={() => (isResetDialogOpen = true)}
						>
							Load sample
						</Button.Root>
					</div>
				</div>
				<RecipeEditor {recipe} onRecipeChange={handleRecipeChange} readonly={isSharedView} />
			</div>

			<div
				class={[
					'app-scrollbar min-w-0 xl:sticky xl:top-0 xl:max-h-screen xl:self-start xl:overflow-y-auto xl:py-3 xl:pr-2 print:static print:block! print:max-h-none print:overflow-visible print:p-0',
					activeView !== 'preview' && 'max-xl:hidden'
				]}
			>
				<div class="mb-3 flex items-center gap-3 print:hidden">
					{#if !isSharedView}
						<fieldset class="flex rounded-full bg-[#ece3d3] p-1">
							<legend class="sr-only">Card style</legend>
							{#each themeOptions as { value, label } (value)}
								<label
									class="flex h-9 cursor-pointer items-center rounded-full px-4 text-sm font-medium text-stone-700 has-checked:bg-white has-checked:text-stone-950 has-focus-visible:ring-3 has-focus-visible:ring-amber-600"
								>
									<input
										type="radio"
										name="card-style"
										class="sr-only"
										{value}
										checked={recipe.theme === value}
										onchange={() => handleRecipeChange({ ...recipe, theme: value })}
									/>
									{label}
								</label>
							{/each}
						</fieldset>
					{/if}
					<p class="ml-auto text-[0.74rem] max-xl:hidden tracking-[0.28em] text-stone-700 uppercase">Live Preview</p>
					<span class="inline-block size-2 rounded-full bg-[#f5b67d] max-xl:hidden"></span>
				</div>
				<RecipePreview {recipe} onRecipeChange={handleRecipeChange} readonly={isSharedView} />
			</div>
		</section>
	</div>
</div>

<AlertDialog.Root bind:open={isResetDialogOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Load the sample recipe?</AlertDialog.Title>
			<AlertDialog.Description>
				This replaces your current draft with the sample recipe.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action onclick={resetRecipe}>Load sample</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root bind:open={isImportDialogOpen}>
	<AlertDialog.Content class="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-2xl">
		<AlertDialog.Header>
			<AlertDialog.Title>Import recipe JSON</AlertDialog.Title>
			<AlertDialog.Description>
				Paste a JSON object with recipe fields to populate the current draft.
			</AlertDialog.Description>
		</AlertDialog.Header>

		<div class="space-y-2">
			<Textarea.Root
				rows={14}
				bind:value={importJsonText}
				class="h-80 max-h-[60vh] resize-y overflow-y-auto font-mono text-xs [field-sizing:fixed]"
			/>
			{#if importError}
				<p class="text-sm text-destructive">{importError}</p>
			{/if}
		</div>

		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action onclick={applyImportJson}>Import</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<Toaster richColors closeButton position="bottom-right" />
