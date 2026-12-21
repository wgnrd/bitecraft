import auto from '@sveltejs/adapter-auto';
import adapterStatic from '@sveltejs/adapter-static';

// GitHub Pages serves the app from a sub-path, so its build sets BASE_PATH. Netlify leaves it empty.
const base = process.env.BASE_PATH ?? '';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	kit: {
		adapter: base ? adapterStatic() : auto(),
		paths: { base }
	}
};

export default config;
