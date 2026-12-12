# Design v4: "Warm and friendly" (MediaCut)

> Status: **Built**. Mockups: [`mockups/v4/overview.png`](./mockups/v4/overview.png) for today's screens and
> [`mockups/v4/overview-all-media.png`](./mockups/v4/overview-all-media.png) for audio, photo and PDF tools (planned).
> Replaces v3 "The cutting mat" (still in git history; [UNSLOP.md](./UNSLOP.md) is the audit of v3, and its
> copy, spacing, focus and tap-target rules still apply).

## Brief
- **Subject:** a small, private tool for cutting, joining and converting your own files.
- **Audience:** everyday, non-technical people.
- **Primary job:** change a file and save it without fear of breaking anything.
- **Direction chosen by the owner:** warm and friendly, named **MediaCut**.

## The one signature detail
A **dashed "cut here" line with scissors**, the way it's printed on a coupon. Anyone knows what it means.
- Pick screen: the drop area's border, with scissors sitting on the line.
- Editing bar: the cut marks are dashed lines, and the handles hold scissors.
- Done screen: the pieces of the new file meet along a dashed seam, and a tick pops in.

Everything else stays quiet: a warm white page, white cards, one coral button per screen.

## Tokens (`src/index.css`)

### Colour
| Name | Light | Role |
|---|---|---|
| `bg` | `#FFF7F1` | Page, a warm white |
| `card` | `#FFFFFF` | Cards |
| `raised` | `#FFEFE4` | Hover, sound-wave strips |
| `ink` | `#2B211C` | Text |
| `muted` | `#75625A` | Secondary text (5.4:1 on `bg`) |
| `line` / `line-strong` | `#F1DFD2` / `#E3C6B3` | Card edges / button and input edges |
| `coral` | `#FF6A3D` | **The** main button on each screen, with dark text (5.5:1). Pressable edge `coral-deep` |
| `keep` | `#22995F` | The part that stays (tag `#157347` with white text) |
| `remove` | `#D93666` | The part that goes, as stripes (tag `#B3224F` with white text) |
| `blue`, `sun` + soft tints | | Backgrounds of the task pictures only |

Dark mode follows the system: warm dark `#1B1512` page, `#251E1A` cards; coral, keep and remove stay recognisable.

### Type
- **Fredoka** (rounded) for headings, the app name and big numbers. **Figtree** for everything else.
- Scale: 15 / 17 / 20 / 30 / 40 / 50 px. Tabular numbers everywhere. No monospace, no ALL CAPS.

### Shape
- Buttons and inputs are pills. Cards 24px, small pictures 12px.
- No grey drop shadows. The main button has a darker edge underneath that sinks when pressed; a chosen card gets an ink edge.
- Icons: Lucide, 20px, stroke 2.

## Colour rules
- **Green = kept, pink-red = removed**, on every screen and in every task picture.
- **Coral = the main action.** One per screen.
- Task cards each get a soft tint (green, pink, blue, yellow) behind a small picture of what the task does.

## Motion
- One moment: on Done the pieces slide together and the tick pops in (about 650 ms, once). Reduced motion: it simply appears.
- Everything else moves only when the user acts.

## Rules kept from earlier passes
- Every tap target is at least 44px. Visible focus ring: 2px ink plus a soft coral halo.
- Sentence case; no "·" lists, no "→" on buttons; errors say what happened and how to fix it.
- The action keeps its name: the button says **Save**, the result says **Saved**.
