const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

const escapeSvgText = (value: string): string =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');

const blobToDataUrl = (blob: Blob): Promise<string> =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob.'));
		reader.onloadend = () => {
			if (typeof reader.result === 'string') {
				resolve(reader.result);
				return;
			}

			reject(new Error('Failed to convert blob to data URL.'));
		};
		reader.readAsDataURL(blob);
	});

const fetchAsDataUrl = async (url: string): Promise<string> => {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Image request failed with ${response.status}.`);
	}

	return blobToDataUrl(await response.blob());
};

const copyComputedStyles = (source: HTMLElement, target: HTMLElement) => {
	const computed = window.getComputedStyle(source);
	const cssText = Array.from(computed)
		.map((property) => `${property}: ${computed.getPropertyValue(property)};`)
		.join(' ');

	target.setAttribute('style', cssText);
};

const cloneNodeForExport = async (source: Element): Promise<Element> => {
	const clone = source.cloneNode(false) as Element;

	if (source instanceof HTMLElement && clone instanceof HTMLElement) {
		copyComputedStyles(source, clone);
	}

	if (source instanceof HTMLImageElement && clone instanceof HTMLImageElement) {
		const currentSrc = source.currentSrc || source.src;
		if (currentSrc) {
			try {
				clone.src = await fetchAsDataUrl(currentSrc);
			} catch {
				throw new Error(
					'The image source blocks copying. Use an image URL that allows cross-origin access or remove the hero image.'
				);
			}
		}
	}

	for (const child of Array.from(source.childNodes)) {
		if (child.nodeType === Node.TEXT_NODE) {
			clone.appendChild(document.createTextNode(child.textContent ?? ''));
			continue;
		}

		if (child.nodeType !== Node.ELEMENT_NODE) {
			continue;
		}

		clone.appendChild(await cloneNodeForExport(child as Element));
	}

	return clone;
};

type ExportSize = { width: number; scale: number };

const CARD_SIZE: ExportSize = { width: 800, scale: 2 };

const usesCharacterIn = (text: string, unicodeRange: string): boolean => {
	const ranges = unicodeRange.split(',').map((range) => {
		const [start, end = start] = range.trim().replace(/^U\+/i, '').split('-');
		return [Number.parseInt(start, 16), Number.parseInt(end, 16)];
	});

	return Array.from(text).some((character) => {
		const code = character.codePointAt(0) ?? 0;
		return ranges.some(([start, end]) => code >= start && code <= end);
	});
};

// An SVG drawn as an image cannot load the page's web fonts, so the ones it needs go inside it.
const createEmbeddedFontCss = async (text: string): Promise<string> => {
	const fontSheetUrls = Array.from(document.styleSheets)
		.filter((sheet) => !sheet.href || new URL(sheet.href).origin === window.location.origin)
		.flatMap((sheet) => Array.from(sheet.cssRules))
		.filter((rule): rule is CSSImportRule => rule instanceof CSSImportRule)
		.map((rule) => rule.href)
		.filter((href) => href.startsWith('https://fonts.googleapis.com/'));

	const sheets = await Promise.all(
		fontSheetUrls.map(async (url) => {
			const response = await fetch(url);
			if (!response.ok) throw new Error(`Font request failed with ${response.status}.`);
			return response.text();
		})
	);
	const faces = (sheets.join('\n').match(/@font-face\s*{[^}]*}/g) ?? []).filter((face) => {
		const range = face.match(/unicode-range:\s*([^;}]+)/)?.[1];
		return !range || usesCharacterIn(text, range);
	});

	// Weights of a variable font share one file, so each file is fetched once.
	const files = new Map<string, Promise<string>>();
	return (
		await Promise.all(
			faces.map(async (face) => {
				const url = face.match(/url\(([^)]+)\)/)?.[1];
				if (!url) return '';
				if (!files.has(url)) files.set(url, fetchAsDataUrl(url));
				return face.replace(url, (await files.get(url)) ?? url);
			})
		)
	).join('\n');
};

const createSvgDataUrl = async (node: HTMLElement, rect: DOMRect): Promise<string> => {
	const text = node.textContent ?? '';
	const fontCss = await createEmbeddedFontCss(text + text.toUpperCase()).catch(() => {
		throw new Error('Could not load the card fonts. Check your connection and try again.');
	});
	const clonedNode = await cloneNodeForExport(node);
	const serializedNode = new XMLSerializer().serializeToString(clonedNode);
	const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
	svg.setAttribute('xmlns', SVG_NAMESPACE);
	svg.setAttribute('xmlns:xlink', XLINK_NAMESPACE);
	svg.setAttribute('width', `${Math.ceil(rect.width)}`);
	svg.setAttribute('height', `${Math.ceil(rect.height)}`);
	svg.setAttribute('viewBox', `0 0 ${Math.ceil(rect.width)} ${Math.ceil(rect.height)}`);

	const foreignObject = document.createElementNS(SVG_NAMESPACE, 'foreignObject');
	foreignObject.setAttribute('width', '100%');
	foreignObject.setAttribute('height', '100%');
	foreignObject.innerHTML = serializedNode;
	const style = document.createElementNS(SVG_NAMESPACE, 'style');
	style.textContent = fontCss;
	svg.append(style, foreignObject);

	const serializedSvg = new XMLSerializer().serializeToString(svg);
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serializedSvg)}`;
};

const dataUrlToImage = (dataUrl: string): Promise<HTMLImageElement> =>
	new Promise((resolve, reject) => {
		const image = new Image();
		image.decoding = 'async';
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error('Failed to rasterize recipe card.'));
		image.src = dataUrl;
	});

const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
	new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (blob) {
				resolve(blob);
				return;
			}

			reject(new Error('Failed to create PNG image.'));
		}, 'image/png');
	});

const renderElementToPng = async (
	source: HTMLElement,
	{ width, scale }: ExportSize = CARD_SIZE
): Promise<Blob> => {
	await document.fonts.ready;

	// Lay the card out off screen at one width, so the image does not depend on the author's window.
	const host = document.createElement('div');
	host.inert = true;
	host.style.cssText = `position: fixed; top: 0; left: -10000px; width: ${width}px;`;
	const node = source.cloneNode(true) as HTMLElement;
	host.appendChild(node);
	document.body.appendChild(host);

	try {
		const rect = node.getBoundingClientRect();
		const image = await dataUrlToImage(await createSvgDataUrl(node, rect));
		const canvas = document.createElement('canvas');
		canvas.width = Math.ceil(rect.width * scale);
		canvas.height = Math.ceil(rect.height * scale);

		const context = canvas.getContext('2d');
		if (!context) {
			throw new Error('Canvas is not available in this browser.');
		}

		context.scale(scale, scale);
		context.drawImage(image, 0, 0, rect.width, rect.height);
		return await canvasToBlob(canvas);
	} finally {
		host.remove();
	}
};

export const copyElementImageToClipboard = async (node: HTMLElement): Promise<void> => {
	if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
		throw new Error('Image clipboard is not available in this browser. Download the image instead.');
	}

	// The clipboard gets the promise, because Safari only allows a write started by the click itself.
	const blob = renderElementToPng(node);
	await Promise.all([blob, navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])]);
};

export const downloadElementImage = async (
	node: HTMLElement,
	fileName: string,
	size?: ExportSize
): Promise<void> => {
	const url = URL.createObjectURL(await renderElementToPng(node, size));
	const link = document.createElement('a');
	link.href = url;
	link.download = fileName;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
};
