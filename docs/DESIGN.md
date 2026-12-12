# Design v3: "The cutting mat"

> Status: **Built**, with the unslop changes in [UNSLOP.md](./UNSLOP.md), which win where the two differ. Mockups: [`mockups/v3/overview.png`](./mockups/v3/overview.png)
> Made with the `frontend-design` skill. The app-relevant rules from `design-taste-frontend` are included.
> Reviewed with the `unslop` plugin: see [UNSLOP.md](./UNSLOP.md) for the audit and the changes it makes to this proposal.

## Brief (unchanged)
- **Subject:** a small, private tool for cutting and joining your own audio and video.
- **Audience:** everyday, non-technical people.
- **Primary job:** cut a file and save it without fear of breaking anything.

## Where the look comes from
Before computers, people edited media by hand on an editing bench. Tape and film were laid on a **green self-healing cutting mat**, marked with a **red grease pencil** where to cut, and joined with **yellow splicing tape**. Those three materials give the design its colours and its meaning:

| Material | Meaning in the app |
|---|---|
| Cutting mat (green, with a grid) | The place where you work on your file: the drop zone and the editing bar |
| Red grease pencil | Parts that **go away** |
| Yellow splicing tape | Parts you **keep** and the **Save** action: what you get |

## Tokens

### Colour
| Name | Hex | Role |
|---|---|---|
| Light table | `#ECEEE9` | Page background |
| Paper | `#FFFFFF` | Panels |
| Ink | `#1D2A36` | Text, borders on focus (a deep blue-grey, not a stand-in black) |
| Graphite | `#5B6672` | Secondary text |
| Mat | `#24493B` (grid `#2F5D4B`) | Editing surface |
| Splice yellow | `#FFC93C` | Kept part, primary button (Ink text on it) |
| Pencil red | `#D8432F` | Removed part |

Dark mode uses the same materials: the page turns to the mat colour family (`#14231D`), panels become `#1B2B24`, and the yellow and red stay.

### Type
- **Atkinson Hyperlegible Next** for everything. It was designed by the Braille Institute to be easy to read, especially for people with low vision; that is exactly this audience. Headings use weight 800 with a slightly tight letter-spacing; body uses 400 and 600.
- **Atkinson Hyperlegible Mono** only for **timecodes** (1:20, 3:42), the numbers the user is actually moving. It's the same family, so it reads as one voice. It's never used for labels.
- Scale (≈1.25): 15 · 17 (body) · 21 · 26 · 34 · 44 px.

### Shape and depth
- Radii follow a hierarchy instead of one value everywhere: panels 14px, controls 10px, the tape strip 4px.
- **No drop shadows on panels**; they get a 1px border on the light table.
- Only buttons have depth: a 3px bottom edge like a physical key. They step up 1px on hover and press down on click (taste rule 5).

## Layout
```
Pick a file                      Choose a task                    Edit
┌───────────────────────────┐   ┌───────────────────────────┐   ┌──────────────────┬───────┐
│ Headline (left aligned)   │   │ [thumb] holiday.mp4       │   │   preview        │ new   │
│ one line of help          │   │ What do you want to do?   │   │                  │ file  │
│ ┌───────────────────────┐ │   │ ┌──────────┐┌──────────┐  │   ├──────────────────┤ panel │
│ │  CUTTING MAT  (grid)  │ │   │ │ strip    ││ strip    │  │   │ ▓ MAT ▓ strip ▓▓ │       │
│ │  drop your file here  │ │   │ │ diagram  ││ diagram  │  │   │  ✂ red ✂         │ Save  │
│ │  [ Choose a file ]    │ │   │ └──────────┘└──────────┘  │   ├──────────────────┤       │
│ └───────────────────────┘ │   │ (×2 rows)                 │   │ Remove 1:20–1:48 │       │
└───────────────────────────┘   └───────────────────────────┘   └──────────────────┴───────┘
```
- **Left aligned** throughout (it reads like a form, not a poster). Equal left and right edges on one 1160px column.
- The **cutting mat** is the one bold element. It appears as the drop zone and as the surface under the editing bar; everything around it stays quiet.
- **Task cards show what happens instead of an icon:** a tiny strip diagram (keep: the ends greyed out; remove: the middle cut out and the two ends taped together; join: two strips becoming one; change type: a strip becoming a sound wave). The structure carries the information.
- The step numbers stay because the steps really are a sequence.

## Copy rules
- Sentence case everywhere. No ALL-CAPS labels, no "·" lists, no "→" on buttons or cards.
- File details read as a sentence: "Video, 4 min 10 sec, 52 MB".
- Errors say what happened and how to fix it, and never apologise: "Saving stopped: this file is too big for your browser's memory. Save a shorter part, or tick Make file smaller."
- The action keeps its name: the button says **Save**, the result says **Saved**.

## Motion
- **One orchestrated moment:** on the Done screen, the two kept pieces slide together and a piece of yellow tape is pressed over the seam (≈600 ms, once). With reduced motion it simply appears.
- Everything else moves only when the user acts: buttons step and press; a handle grows slightly while dragged.

## App-relevant rules from the taste skill
- No violet or indigo (the old `#4F46E5` goes).
- Every control and tap target is at least **44px**, with 8px between targets.
- A visible focus ring (2px Ink + 2px Yellow) that is never hidden under anything.
- Reduced motion respected; no fade-ins on scroll.
- Equal left and right content edges.
- Copy checked with the skill's `copy-lint.mjs`.

## Review against generic defaults (frontend-design pass 2)
| First draft | Problem | Revised to |
|---|---|---|
| Ink `#1B1F24` | A tinted near-black standing in for black is a known tell | `#1D2A36`, a deliberate deep blue-grey "editing room" ink |
| Green for "keep" | Fought the green mat, and there were 3 semantic colours | Keep = **yellow tape**, which is also Save. "Yellow = what you get, red = what goes away" |
| 4 identical task cards with icons and → | The SaaS-card kit | Cards hold **strip diagrams of the result**, with no arrows and no shadows |
| Centered hero headline on Pick | The default landing-page treatment | Left aligned, with the mat as the hero, since it's where you act |
| "YOUR NEW FILE" label | ALL-CAPS eyebrow | "Your new file" in sentence case |
| Inter | Default family for any project | Atkinson Hyperlegible, chosen for this audience's legibility |
