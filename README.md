# Lez 2 Alps

Browser snowboard ride for the crew. Six riders, one course, about two minutes. Dodge the skiers, wave at the après-ski bars.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints.

| Key | Action |
|---|---|
| ← → or A D | steer |
| Space, ↑ or W | jump |
| ↓ or S | brake |
| 1–6, Tab, click | switch rider |

On a phone, hold it sideways: swipe left or right to steer, tap to jump, tap a face to switch rider.

Names, colors and trip dates: `src/config.ts`. Rider costumes: `src/riderModel.ts`. Face avatars: `src/avatars.ts`.

`npm test` checks the ride logic. `npm run build` type-checks and writes a static site to `dist/`.

## Deploy to GitHub Pages

In the repository, set Settings → Pages → Source to "GitHub Actions". Every push to `main` then tests, builds and publishes the site.
