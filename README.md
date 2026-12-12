# MediaCut

Edit your videos, songs, photos and PDFs in seconds. **Your files never leave your computer.**

- **Audio and video:** keep only a part, remove a part, join files or change the file type (ffmpeg compiled to WebAssembly).
- **Photos:** make smaller, resize, crop or rotate, change type (HEIC too), turn into a PDF, remove hidden info.
- **PDFs:** join, remove pages, take out pages, reorder or rotate pages, turn pages into pictures.

Everything runs in the browser, works offline once loaded, and needs no sign-up.

## Run it

```bash
bun install      # also copies the ffmpeg and pdf.js engines into public/
bun run dev      # http://localhost:5173
```

## Build & check

```bash
bun run test     # unit tests + integration tests against your system ffmpeg (skipped if not installed)
bun run build    # type-check + production build in dist/ (installable, works offline)
bun run preview  # serve the production build locally
```

`dist/` is plain static files, so it can be hosted anywhere (Netlify, Vercel, GitHub Pages, any web server).

## Agent skills

Design and UI skills for Claude Code are pinned in `skills-lock.json`. Restore them with:

```bash
npx skills install
```

The [unslop](https://github.com/heydamir/unslop) plugin is declared in `.claude/settings.json`, so Claude Code offers to install it when you trust the folder. To install it by hand: `/plugin marketplace add heydamir/unslop`, then `/plugin install unslop@heydamir`.

## Docs

- [Product requirements](docs/PRD.md)
- [Build plan](docs/BUILD_PLAN.md)
- UI mockups: [audio and video](docs/mockups/v4/overview.png), [all media](docs/mockups/v4/overview-all-media.png)
- [Design v4, warm and friendly](docs/DESIGN.md), and the [unslop audit](docs/UNSLOP.md) of the earlier v3 look

## Limits

- Files up to about 2 GB work best (browser memory).
- Saving re-encodes only when needed. Long videos are cut instantly but snap to the nearest
  keyframe; short videos (≤ 60 s result) are cut frame-exact.
