# Build Plan — MediaCut v1 (first called Local Media Alter)

> Implements [PRD.md](./PRD.md) v2. One git commit per step.

## Folder structure
```
src/
  engine/
    ffmpegClient.ts   # load ffmpeg.wasm (mt if crossOriginIsolated, else st), mount file, run, progress, cancel
    buildCommand.ts   # PURE: (job) -> ffmpeg argument lists; picks exact vs fast cutting automatically
    formats.ts        # output types: labels, extensions, codec args
    probe.ts          # media info via the browser (duration, video/audio, size)
  model/
    edits.ts          # PURE: ranges math — keep/remove ranges -> kept segments, durations
    store.ts          # Zustand store: steps, file, task, ranges, undo history
    autosave.ts       # IndexedDB persistence of the cut list
  ui/
    App.tsx, Header.tsx (brand, step indicator, "Stays on this computer")
    steps/PickFile.tsx, ChooseTask.tsx, Saving.tsx, Done.tsx
    tasks/PartEditor.tsx (Keep + Remove), JoinFiles.tsx, ChangeType.tsx
    components/RangeBar.tsx, Preview.tsx, SaveCard.tsx, Button.tsx
  lib/time.ts         # "3 min 42 sec", "1:20"
public/ffmpeg/        # self-hosted ffmpeg core (copied from node_modules at install)
tests/                # vitest: edits, buildCommand, integration vs system ffmpeg
```

## How cutting works
A file has a list of **kept segments** `{start, end}`. "Keep only a part" means one segment; "Remove a part" means the full length minus the removed ranges. Join turns each file into one segment, in the user's order.
- **Exact** (video results ≤ 60 s, WAV/FLAC, joining files of different kinds, "Make file smaller", type changes that need re-encoding): a single `filter_complex` using `trim`/`atrim` + `concat`, re-encoded.
- **Fast** (MP3/AAC/OGG cuts, long video results, untouched files being re-packaged): `-ss/-to -c copy` per segment, then joined with the concat demuxer.

## Steps
1. Git and docs (PRD v2, this plan, mockups)
2. Scaffold: Vite + React + TS + Tailwind + theme + header/stepper shell + ffmpeg.wasm loads
3. Core logic + tests: `edits.ts`, `time.ts`, `formats.ts`, `buildCommand.ts`, integration test
4. Screens: Pick file → Choose task → Keep/Remove part (bar, preview, play result, undo)
5. Saving: run ffmpeg in a worker, progress/time left/cancel, download, Done screen
6. Join files + Change file type
7. PWA offline + autosave

## Verification
- `bun run test`: unit and integration tests
- `bun run build` passes type checks
- Manual: `bun run dev`, run every task on an MP3 and an MP4, and confirm the saved file plays with the expected length
