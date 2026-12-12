# PRD — MediaCut (first called Local Media Alter)

> Status: **Approved v2** — 2026-12-12. v2 retargets the product at everyday (non-technical) users with a task-first, plain-language UI.
> Mockups: [`docs/mockups/overview.png`](./mockups/overview.png)

---

## 1. Problem
Small edits like trimming a voice note, removing a boring part of a video, joining two clips or turning a video into an MP3 force people into one of two bad options:
- **Online tools** upload private files to someone's server, add watermarks or size limits, and need internet.
- **Pro editors** are heavy and full of jargon, which is overkill for a 10-second job.

## 2. Vision
**"Open a file, fix it, save it — in under 30 seconds. Your file never leaves your computer."**

## 3. Target user
A **non-technical person who just wants the job done**. They know *what* they want ("cut the first 10 seconds", "make this an MP3") but don't know words like codec, bitrate, keyframe or timeline.

## 4. Principles
1. **Private by default:** nothing is uploaded, and the app makes no network requests for media.
2. **Choose a task, not a tool:** the app asks "What do you want to do?"
3. **Plain words only:** no "trim / split / codec / export / CRF / keyframe".
4. **One main button per screen;** smart defaults; options stay hidden until the user asks for them.
5. **Always show what will happen,** for example "New length: 3 min 42 sec".
6. **Non-destructive and forgiving:** the original file is never changed, and **Undo** is always visible.
7. **Works offline** and can be installed (PWA).

---

## 5. Features (v1)

### 5.1 Tasks
| Task (what the user sees) | Audio | Video | Behind the scenes |
|---|---|---|---|
| ✂️ **Keep only a part:** "Cut off the beginning or the end" | ✅ | ✅ | trim / keep selection |
| 🗑️ **Remove a part:** "Delete a section from the middle" (+ "Remove another part") | ✅ | ✅ | delete ranges, then join the rest |
| 🔗 **Join files:** "Put two or more files together" | ✅ | ✅ | concatenate, with reordering |
| 🔄 **Change file type:** "Make it MP3, MP4 and more" | ✅ | ✅ (incl. video → MP3/WAV) | convert |

### 5.2 Shared behaviour
- **Play result** previews the edit, skipping removed parts.
- **Undo** for every change.
- **Save** uses the same file type as the input by default. "Save as…" offers other types, and one checkbox, **"Make file smaller"**, handles quality.
- **Automatic cut accuracy:** audio and short videos are cut exactly (re-encoded); long videos are cut fast (stream copy, snapped to the nearest keyframe). The user never sees this choice.
- **Progress, time left and Cancel** while saving; the Done screen has **Open file** and **Edit another file**.
- **Autosave:** the list of cuts is remembered if the tab closes. The media file itself is never stored.

### 5.3 Supported formats
Input: anything ffmpeg can read (MP4, MOV, MKV, WebM, MP3, WAV, M4A, OGG, FLAC, AAC…).
Output: MP4, WebM, MOV, MKV, MP3, WAV, M4A, OGG, FLAC.

### 5.4 Photos and PDFs (v2)
The pick screen takes any of the four kinds; the first file decides which tasks are offered. Several photos or PDFs can be picked at once and are worked on together.

| Photo task | What it does |
|---|---|
| **Make photos smaller** | Email / print / tiny presets; never makes a file bigger |
| **Resize photos** | Small, medium, large or a typed width |
| **Crop or rotate** | Free, square, wide or tall box; turn left or right |
| **Change photo type** | JPG, PNG or WebP; iPhone HEIC photos open as JPG |
| **Photos to PDF** | One A4 page per photo, in the chosen order |
| **Remove hidden info** | Drops location, camera and date (shown struck out before saving) |

| PDF task | What it does |
|---|---|
| **Join PDFs** | Put PDFs together in the chosen order |
| **Remove pages** | Tap pages, or type them ("4, 5, 11") |
| **Take out pages** | Save only the picked pages as a new PDF |
| **Reorder or rotate pages** | Drag or use arrows; turn sideways pages |
| **Pages to pictures** | Every page as JPG or PNG, normal or extra sharp |

Several output files are saved as one zip. Locked (password) PDFs show a plain error. "Make PDF smaller" is shown as coming later.

### 5.5 Later
- **Audio:** fade in/out, volume and normalize, remove silence
- **Video:** mute, crop, rotate, resize, speed, GIF, screenshot, compress to a target size
- **General:** batch convert

### 5.6 Non-goals
No cloud, accounts, collaboration, AI features, multi-track editing or effects.

---

## 6. UX flow
```
 ① Pick a file  →  ② What do you want to do?  →  ③ Adjust & Save  →  ✅ Done
```
| Screen | Key elements |
|---|---|
| **1. Pick a file** | Big drop area, **Choose a file** button, supported types, and four promises: never uploaded, no sign-up, works offline, no watermark |
| **2. What do you want to do?** | File card (thumbnail, name, length, size) and 4 big task cards, each with an example |
| **3a. Keep / Remove a part** | Big preview with ▶; one bar with thumbnails (video) or a waveform (audio); a **green** (keep) or **red** (remove) box with two handles; a sentence like "Remove from 1:20 to 1:48 (28 seconds)"; buttons **Play result · Undo · Remove another part**; a side card showing the new length, the main **Save** button, "Save as" and "Make file smaller" |
| **3b. Join files** | A list of file cards with ↑/↓, **+ Add file**, the total length, and **Save** |
| **3c. Change file type** | Big choices: "MP4 video (works everywhere)", "MP3 audio", "WAV audio (best quality)", "WebM video (for websites)"… and **Save** |
| **4. Saving / Done** | Progress bar, time left and Cancel → green tick with "Done! Your file is saved.", **Open file · Edit another file**, and "Your original file was not changed." |

A "🔒 Stays on this computer" badge is visible on every screen.

## 7. Visual style
- **Light and friendly;** dark mode follows the system setting.
- Background `#F6F7FB` · Cards `#FFFFFF` · Text `#1F2937` / muted `#6B7280` · Border `#E5E7EB`
- Primary **indigo `#4F46E5`** · Keep **green `#16A34A`** · Remove **red `#EF4444`** · Waveform `#818CF8`
- **Inter** font (bundled with the app); base size 17px; main buttons 52–64px tall; corners 14px; soft shadows
- **Lucide** icons, always paired with a text label

## 8. Tech
| Part | Choice |
|---|---|
| App | React + TypeScript, Vite, Bun |
| Media engine | ffmpeg.wasm 0.12 (self-hosted core files, in a Web Worker) |
| Photos | Canvas + createImageBitmap; heic2any for HEIC; saving through canvas removes hidden info |
| PDFs | pdf.js for page pictures, pdf-lib for building PDFs, fflate for zips (all self-hosted, loaded on demand) |
| Preview | Native `<video>`/`<audio>` |
| Bar and waveform | Custom bar: video frames grabbed via canvas; audio peaks via Web Audio, drawn as SVG |
| UI | Tailwind CSS, native accessible elements, Lucide icons, Inter |
| State | Zustand (with undo history) |
| Offline / autosave | vite-plugin-pwa, IndexedDB |
| Tests | Vitest for the core logic, plus integration tests against the system ffmpeg |

## 9. Constraints
- Files up to about **2 GB** (browser memory limit); the app shows a warning above that.
- Browser ffmpeg is slower than native ffmpeg; long conversions can take minutes.
- Fast multi-threaded ffmpeg needs COOP/COEP headers. Where the host can't set them, the app falls back to single-threaded ffmpeg.

## 10. Success criteria
- Removing a part of a 3-minute file takes **under 30 seconds** from opening the file to saving it.
- **Zero** network requests for media.
- Works **offline** after the first visit.
- Output length matches the "New length" shown, within one frame for exact cuts.

## 11. Open questions
- Final product name
- Hosting: local only or a public site
