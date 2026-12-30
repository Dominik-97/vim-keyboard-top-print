# Vim CZ keyboard viewer

Explore both sets of Czech ISO 105 keycaps in Three.js. The viewer reads the
original SVGs and placement tables in [Phosphor](../Phosphor/) and [Sandstone](../Sandstone/). The case,
switch travel and sculpted profiles are illustrative. See [README.txt](../README.txt)
for the original printing instructions.

## Run locally

Use Node.js 22.12 or newer and a browser with WebGL 2. Start in the repository root.

```sh
cd viewer
npm ci
npm run dev
```

Open the local address printed by Vite. Run `npm run build` to create
`dist/index.html`, a self-contained offline viewer you can open directly.
Rebuild after changing any source artwork.

## Deploy to GitHub Pages

In [Settings → Pages](https://github.com/Dominik-97/vim-keyboard-top-print/settings/pages),
set **Build and deployment → Source** to **GitHub Actions** once.
The [Pages workflow](../.github/workflows/pages.yml) runs on every push to
`main`, including updates to the original SVGs and placement tables. It
installs dependencies from the lockfile, builds the viewer, and publishes
only `viewer/dist/`. The HTML embeds both sets of artwork.

Check the [workflow runs](https://github.com/Dominik-97/vim-keyboard-top-print/actions/workflows/pages.yml)
for the deployment status and published URL. The default site address is
[dominik-97.github.io/vim-keyboard-top-print/](https://dominik-97.github.io/vim-keyboard-top-print/).

### Optional branch-based deployment

For repositories using **Deploy from a branch** as the Pages source, run
`npm run deploy` from `viewer/` with Git push access to `origin`. This replaces
the contents of the `gh-pages` branch with the local build. Select `gh-pages`
and `/ (root)` in Pages settings for that method. The Actions workflow does
not require this command or the `gh-pages` branch.

## Explore the model

- Drag to rotate. Shift-drag or drag with two fingers to pan.
- Scroll or pinch to zoom. Hover or touch and hold for an enlarged legend.
- Click, tap or type to animate a key. Physical positions follow the Czech
  layout, so the Y and Z positions are swapped relative to US QWERTY.
- Use the toolbar to switch finishes, choose a camera angle or reset the view.

The viewer illustrates the printed Vim shortcuts. It does not execute them.
