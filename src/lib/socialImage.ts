import { flushSync, mount, unmount } from 'svelte';
import SocialCard from '$lib/components/SocialCard.svelte';
import { downloadElementImage } from '$lib/image';
import type { Recipe } from '$lib/types';

export type SocialFormat = 'square' | 'story';

const LARGEST_TEXT = 44;
// Smaller than this is hard to read on a phone, where 1080px shrinks to about 390px.
const SMALLEST_TEXT = 28;

const fitText = (card: HTMLElement, content: HTMLElement): boolean => {
	for (let size = LARGEST_TEXT; size >= SMALLEST_TEXT; size -= 1) {
		card.style.fontSize = `${size}px`;
		if (content.scrollHeight <= content.clientHeight && content.scrollWidth <= content.clientWidth) {
			return true;
		}
	}
	return false;
};

export const downloadSocialImage = async (
	recipe: Recipe,
	format: SocialFormat,
	fileName: string
): Promise<string> => {
	await document.fonts.ready;

	const host = document.createElement('div');
	host.inert = true;
	host.style.cssText = 'position: fixed; top: 0; left: -10000px;';
	document.body.appendChild(host);
	const component = mount(SocialCard, { target: host, props: { recipe, format } });

	try {
		flushSync();
		const card = host.firstElementChild as HTMLElement;
		const content = card.querySelector<HTMLElement>('[data-social-content]')!;
		let message = format === 'story' ? 'Story downloaded' : 'Square post downloaded';

		if (!fitText(card, content)) {
			const method = card.querySelector('[data-social-method]');
			if (method instanceof HTMLElement) method.style.display = 'none';
			if (!method || !fitText(card, content)) {
				throw new Error('This recipe is too long for this format. Use Download image instead.');
			}
			message = 'Story downloaded without the method, which did not fit';
		}

		await downloadElementImage(card, fileName, { width: 1080, scale: 1 });
		return message;
	} finally {
		void unmount(component);
		host.remove();
	}
};
