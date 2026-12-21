import type { RecipeTheme } from '$lib/types';

export const themeOptions: { value: RecipeTheme; label: string }[] = [
	{ value: 'classic', label: 'Classic' },
	{ value: 'minimal', label: 'Minimal' },
	{ value: 'bold', label: 'Bold' }
];

export const themeStyles: Record<
	RecipeTheme,
	Record<
		'paper' | 'title' | 'description' | 'panel' | 'label' | 'meta' | 'heading' | 'text' | 'bullet' | 'stepNumber',
		string
	>
> = {
	classic: {
		paper: 'bg-white',
		title: 'font-serif text-stone-950',
		description: 'border-stone-200 text-stone-700 italic',
		panel: 'bg-stone-200',
		label: 'text-stone-600',
		meta: 'text-stone-900',
		heading: 'border-stone-200 text-stone-900',
		text: 'text-stone-800',
		bullet: 'bg-[#9b4d12]',
		stepNumber: 'text-[#9b4d12]'
	},
	minimal: {
		paper: 'bg-white',
		title: 'font-sans font-medium tracking-[-0.035em] text-stone-950',
		description: 'border-transparent !pl-0 text-stone-600',
		panel: 'rounded-none border-y border-stone-300 !px-0',
		label: 'text-stone-600',
		meta: 'text-stone-900',
		heading: 'border-stone-300 text-stone-900',
		text: 'text-stone-800',
		bullet: 'bg-stone-400',
		stepNumber: 'text-stone-500'
	},
	bold: {
		paper: 'border-transparent bg-[#8a3510]',
		title: 'font-serif text-[#fff3df]',
		description: 'border-[#c9764a] text-[#ffe3c4] italic',
		panel: 'bg-[#6d270a]',
		label: 'text-[#f5cfa8]',
		meta: 'text-[#fff3df]',
		heading: 'border-[#c9764a] text-[#fff3df]',
		text: 'text-[#fff3df]',
		bullet: 'bg-[#f7b97a]',
		stepNumber: 'text-[#f7b97a]'
	}
};

// A bare number or range ("15", "20-30") means minutes; anything else already names its unit.
export const formatTime = (value: string): string =>
	/^\d[\d\s–-]*$/.test(value) ? `${value} min` : value || '-';
