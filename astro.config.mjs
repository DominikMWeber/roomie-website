// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	// Starlight reads its locales from this config: German at the root, English under /en/.
	i18n: {
		defaultLocale: 'de',
		locales: ['de', 'en'],
		routing: {
			prefixDefaultLocale: false,
		},
	},
	integrations: [
		starlight({
			title: { de: 'roomie Doku', en: 'roomie Docs' },
			// The rest of the site has no 404 page of its own design; don't let Starlight claim it.
			disable404Route: true,
			customCss: ['./src/styles/fonts.css', './src/styles/tokens.css', './src/styles/starlight.css'],
			sidebar: [
				{
					label: 'Los geht’s',
					translations: { en: 'Getting started' },
					items: ['docs', 'docs/setup'],
				},
				{
					label: 'Referenz',
					translations: { en: 'Reference' },
					items: ['docs/reference/leds'],
				},
			],
		}),
	],
});
