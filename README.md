<p align="center">
  <a href="https://wagnerdominik.at/bitecraft/">
    <img src="docs/cover.png" alt="BiteCraft: write a recipe, get a card worth sharing. Three recipe cards in the Classic, Bold and Minimal styles.">
  </a>
</p>

<p align="center">
  <strong><a href="https://wagnerdominik.at/bitecraft/">Try it live</a></strong>
  · no account needed
</p>

BiteCraft turns a recipe into a designed card. You write on one side, the card updates on the other, and you share it as a link, an image or a printed page. Everything runs in the browser, and your draft is saved there as you type.

![The BiteCraft editor, with the recipe form on the left and the live card on the right](docs/editor.png)

## What it does

- **Fast to fill in.** Paste a whole ingredient list and it becomes rows, with the amounts split out. `400g spaghetti` and `2-3 EL Olivenöl` both work.
- **Keeps what you type.** `1/2 cup`, `4-6` and `1 hour` stay exactly as written.
- **Three card styles.** Classic, Minimal and Bold, with an optional photo you can zoom and position.
- **Undo.** For deleted rows, imports and replaced recipes.
- **Works on phones,** with a switch between editing and preview.

## Share it any way you like

![A full recipe card, a square post and a story](docs/formats.png)

| Format | Good for |
|---|---|
| **Link** | Sending a recipe that others can open and use as their own draft |
| **Card image** | Chats and documents |
| **Square post**, 1080×1080 | Social feeds |
| **Story**, 1080×1920 | Ingredients and method, clear of Instagram's own buttons |
| **Print** | The kitchen |
| **JSON** | Backups and moving recipes around |

## How it works

- **Share links need no database.** The recipe is compressed with gzip and stored in the link itself.
- **Exported images match the screen.** The card is laid out off screen at a fixed width, its fonts and photo are embedded in an SVG, and the browser draws that to a PNG.
- **Stories fit themselves.** Text shrinks until the recipe fits, but never below a readable size. If the method still doesn't fit, it is left out and the app says so.
- **Old recipes keep opening.** Drafts, links and imports are checked and converted to the current format when they load.

**Built with** [SvelteKit](https://svelte.dev/docs/kit), [Svelte 5](https://svelte.dev/), TypeScript, [Tailwind CSS v4](https://tailwindcss.com/) and [Bits UI](https://bits-ui.com/).

## Run it locally

You need Node.js 22.18 or later and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev
```

Then open `http://localhost:5173`.

| Command | What it does |
|---|---|
| `pnpm build` | Creates a production build |
| `pnpm preview` | Serves that build locally |
| `pnpm check` | Checks types |
| `pnpm test` | Runs the tests |

<details>
<summary>Project structure</summary>

```text
src/
  routes/+page.svelte                 App shell, sharing and drafts
  lib/
    components/RecipeEditor.svelte    Form
    components/RecipePreview.svelte   Card
    components/SocialCard.svelte      Square post and story
    cardStyle.ts                      Card styles
    image.ts                          Card to PNG
    socialImage.ts                    Fits and exports social images
    pasteList.ts                      Reads pasted ingredients and steps
    share.ts                          Share links
    storage.ts                        Drafts and format conversion
```

</details>

<details>
<summary>Recipe JSON</summary>

```json
{
  "title": "Cold Sesame Noodles",
  "description": "Chewy noodles in a silky sesame dressing.",
  "servings": "2",
  "prepTime": "15",
  "cookTime": "5",
  "ingredients": [{ "amount": "200 g", "name": "wheat noodles" }],
  "steps": ["Cook the noodles, then rinse under cold water."],
  "theme": "minimal"
}
```

A bare number in `prepTime` or `cookTime` means minutes. `theme` is `classic`, `minimal` or `bold`.

</details>

## Good to know

- BiteCraft holds one draft at a time. Use a link or JSON to keep other recipes.
- Photos are added by URL. Some websites block their images from being exported, and the app tells you when that happens.
- Very long recipes don't fit in a share link.

## Deployment

Every push to `main` is checked, built with `BASE_PATH=/bitecraft` and published to GitHub Pages by [this workflow](.github/workflows/pages.yml).

## Photo credits

The photos in the pictures above are from [Unsplash](https://unsplash.com/license): [chicken](https://unsplash.com/photos/ashL5eH-osc) by Eiliv Aceron, [gnocchi](https://unsplash.com/photos/Zmhi-OMDVbw) by Sebastian Coman Photography and [noodles](https://unsplash.com/photos/grDcbeK2MRY) by Focused on You. The MIT license covers the code, not these photos.

## License

[MIT](LICENSE)
