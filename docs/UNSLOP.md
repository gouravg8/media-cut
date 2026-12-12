# Unslop pass

> Made with the [unslop](https://heydamir.design/unslop) skill by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0.
> Status: **Approved and applied** to v3 (commits `e258d72`, `fd8a160` and the one after them). v3 has since been replaced by v4 "warm and friendly" ([DESIGN.md](./DESIGN.md)); the copy, spacing, focus and tap-target rules here still apply.

The app as it is today (v2, indigo) was screenshotted at 1440×900 and its code was checked against unslop's list of signs. The result is **heavy slop**: signs show up in colour, type, icons, copy and spacing. So the full nine-pass process applies. Instead of inventing a third look, the pass starts from the pending v3 "cutting mat" proposal ([DESIGN.md](./DESIGN.md)) and tightens it where v3 still breaks unslop's rules.

## 1. Audit of the current app

### Surfaces and colour
- Indigo `#4F46E5` everywhere: primary button, step dots, drop-zone border, upload icon disc, file-thumbnail tile, Tip box, join numbers, audio preview background (`steps/PickFile.tsx:39-42`, `Header.tsx`, `components/SaveCard.tsx:41`, `components/RangeBar.tsx:81`, `components/Preview.tsx:23`). It's the purple-blue family, and it's on so many things that nothing stands out.
- Coloured shadows: an indigo glow under the primary button (`--shadow-primary`, `components/Button.tsx:14`) and an indigo hover shadow on the task cards (`steps/ChooseTask.tsx:76`).
- Four tinted icon tiles on the task cards, one per hue: green, red, amber and indigo (`steps/ChooseTask.tsx:12-15`).
- The "Stays on this computer" badge is a green pill (`Header.tsx:46`), and the Done tick is a green disc with a 12px green ring (`steps/Done.tsx:19`).

### Type
- Headings at weight 700 and 800, with negative tracking (`tracking-tight`) on headings of 24 to 34px (`steps/PickFile.tsx:22`, `tasks/TaskHeader.tsx:11`, `tasks/PartEditor.tsx:66`, `steps/ChooseTask.tsx:68`).
- "YOUR NEW FILE" is an uppercase label with wide tracking, and the 34px figure under it is weight 800 (`components/SaveCard.tsx:31-32`).
- 15 different text sizes and 4 weights across the UI (`font-bold` ×19, `font-semibold` ×13, `font-extrabold` ×2).
- Inter, which nobody chose on purpose.

### Icons
- Each task-card icon has its own colour, and none of them shows what the task does (`steps/ChooseTask.tsx`).
- `→` on every task card (`steps/ChooseTask.tsx:87`).
- The Pick screen has four boxed icons in a trust strip below the drop zone (`steps/PickFile.tsx:62`). That's the feature-card pattern.

### Copy
- `Done! Your file is saved.` (`steps/Done.tsx:22`) and `Welcome back! You were editing this file.` (`steps/ChooseTask.tsx:58`) use exclamation marks, and the second one is a greeting.
- `Edit your audio or video in seconds`: "in seconds" is a speed claim nobody can check, and a large video doesn't finish in seconds.
- `e.g. …` lines under every task card repeat the line above them.
- Labels end with full stops: `Drag the red box over the part you don't want`, `Your original file was not changed.`

### Spacing and components
- 30+ arbitrary values off the 4px scale (`text-[15px]`, `text-[17px]`, `text-[19px]`, `text-[23px]`, `size-[19px]`, `size-[38px]`, `border-[9px]`, `rounded-[22px]`).
- One radius for nearly everything (`rounded-xl`/`2xl`), and `rounded-full` on steps, badges, icon tiles and numbers.
- The Tip box is a tinted indigo card inside a white card (`components/SaveCard.tsx:41`).

### Motion
- The Saving screen shows a looping 9px spinner ring and a progress bar at the same time (`steps/Saving.tsx:51-54`). The bar already shows that it's working.

## 2. Where v3 still breaks unslop
v3 already fixes most of the list above: it drops indigo, the icon tiles, the uppercase label, the arrows and the trust strip, adds strip diagrams and switches the font. These are the parts unslop would still change:

| v3 as proposed | Unslop rule | Change |
|---|---|---|
| Headings at weight 800 with tight tracking | Weights 400 to 600, hierarchy from size; no negative tracking under 40px | Headings at **600**, tracking 0. Hierarchy comes from size (34 / 26 / 21) and from Ink vs Graphite |
| Yellow on Save, step ticks, the play button, the playhead, the kept part and the button edges | One accent, used rarely | Yellow only on **Save** and on **tape**: kept part, seams. Step ticks turn Ink, the play button is white with an Ink icon, the playhead is white |
| 3px "key" edge on every button, which also lifts on hover | One signature detail, not two; nothing moves on hover | Plain buttons (hairline, 10px radius). Hover changes the colour; press scales to 0.98. The tape is the only signature |
| Dark mode turns the whole page mat-green | App surfaces stay neutral; the world shows in the moments | Dark mode uses a neutral graphite ramp. The mat stays green, as the one rich object |
| The mat is the drop zone, the edit bar and the Done panel, and it's also behind the task cards on hover | One bright element per screen | One mat per screen: Pick (drop zone), Edit (bar), Done (splice). The Choose screen has no mat, only the small diagrams |
| `Drag the red marks over the part you don't want.` and `Your original file was not changed.` | Short labels have no trailing period | Periods dropped |
| 15 / 17 / 21 / 26 / 34 / 44 type scale | Fine | Kept; 44 is used only for the Pick headline on desktop |

## 3. Direction

- **Product.** A private tool in the browser that lets anyone cut, join or convert their own audio and video, without uploading it anywhere.
- **Character.** Careful, handmade, reassuring.
- **World.** The film editor's bench: a green self-healing cutting mat, a red grease pencil and yellow splicing tape.
- **Moments.** The film strip lying on the mat: the drop zone on Pick, the editing bar on Edit, and the two pieces taped together on Done. That is the one bright thing on each screen.
- **Signature.** A short piece of **yellow splicing tape over every seam**: where the two ends meet after a removed part, between files in Join, in the task diagrams and on Done. It's used nowhere else.

## 4. Tokens after the pass

| Role | Light | Dark |
|---|---|---|
| Page | `#ECEEE9` | `#141415` |
| Panel | `#FFFFFF` | `#19191B` |
| Raised (input, selected row) | `#F3F4F0` | `#232325` |
| Hairline | Ink at 10% | Text at 8% |
| Primary text | Ink `#1D2A36` | `#EDEDED` |
| Secondary text | Graphite `#5B6672` | `#A1A1A6` |
| Muted (meta on panels only; 4.6:1 on white) | `#6E7781` | `#85858B` |
| Mat (moment only) | `#24493B`, grid `#2F5D4B` | same |
| Accent: tape and Save | Splice yellow `#FFC93C`, with Ink text (9.5:1) | same |
| Removed | Pencil red `#D8432F`; as text on paper, `#B8341F` (5.9:1) | `#E5604C` |

- **Spacing:** a 4px scale only. Panel padding is 24, compact rows 16, the page edge 24 on desktop and 16 on phones, and 32 between sections.
- **Radius:** panels 16, controls and buttons 10, the tape strip and keycaps 4. Inner radius = outer − padding.
- **Type:** Atkinson Hyperlegible Next 400 and 600, plus Atkinson Hyperlegible Mono for timecodes only. All numbers use tabular figures.
- **Depth:** no shadows on panels. Hairlines on the light page. One soft neutral shadow, `0 8px 24px rgba(0,0,0,.06)`, used only for the phone Save bar.
- **Motion:** one curve, `cubic-bezier(0.22, 1, 0.36, 1)`; 150ms for hover and press, 400ms for the one splice moment on Done, and none with reduced motion. The Saving screen shows the progress bar only, with no spinner.

## 5. Result
Applied in unslop's pass order:
1. **Tokens, type and shared components.** `src/index.css` holds the ramp, the bench colours, the 4px type scale and the motion curve. Button, Card, Header, FileCard, SaveCard, RangeBar and Preview were rebuilt on them, and a focus ring and reduced motion were added globally. shadcn/ui was **not** added. The app has two base components, and the native select and checkbox are already accessible, so a component library would add dependencies without changing what people see.
2. **Screens.** Pick uses the mat as the drop zone, with a loose strip of film. Choose shows the strip diagrams. Edit has the film strip on the mat. Join has tape over the seam between files. Saving shows progress only. Done has the splice. The copy was fixed along the way.
3. **Check.** Every item in section 1 is gone. The only gradients left are the painted film frames, which are content. The only spinner left shows a file being read right now. All tap targets are at least 44px. No screen scrolls sideways at 320, 390 or 1440px. The save, join and interaction end-to-end runs and the 39 unit and integration tests pass.

Also fixed on the way: after opening Change file type and going back to another task, the app kept the converted format, so a video could be saved as MP3 by accident.
