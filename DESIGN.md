# BothPlates design system

## Direction: "Night Ice"

BothPlates is a gym at night: a dark room lit by cold blue neon, with real objects in it. These include a chrome logo slab, a plate rail, a food shelf with a plate that is half gym plate and half dinner plate, a locker, a records flip-board, and a panel of tools hanging on the wall. Every screen is a place in that gym, not a page of cards.

Mode: **Operate**. People use it on the gym floor, one-handed, between sets, often with sweaty hands and bright overhead light or a dim corner. Precision, big targets and fast reading come first. The room and objects are the identity, and must never slow a task down.

### Principles

1. **Objects, not widgets.** When a number has a physical twin (plates, a shaker, a flip-board), show the object. Use plain UI only for forms and lists.
2. **One blue.** The accent `#3BA1FF` means "you can act here" or "this is lit/now". Use it for nothing else. Text placed on a blue glow uses the "accent on art" tint `#BFE6FF`.
3. **Loud headings, quiet body.** Titles are Barlow Condensed, heavy, italic, uppercase. Body and controls are the system sans at 16px or more.
4. **Thumb first.** Every control is at least 44×44 (main actions 54–56 tall). The main action of a screen sits in the bottom third.
5. **Calm by default.** Motion explains changes (a lamp lights, a plate drops). It never decorates, never starts on a timer, and Reduce Motion gets a still version.
6. **Plain words.** Name things the way a lifter would ("Up next", "Not rated", "Add your age."). No developer language, no exclamation marks, curly apostrophes.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#101214` | Page |
| `--s1` / `--s2` / `--s3` | `#16191C` / `#1E2125` / `#292D32` | Raised surfaces, in steps |
| `--ink` | `#F3F4F0` | Main text |
| `--mute` | `#9AA0A8` | Secondary text (6.9:1 on bg) |
| `--acc` (`-hi`, `-lo`) | `#3BA1FF` (`#5AB0FF`, `#348EE0`) | Actions, live state |
| accent on art | `#BFE6FF` | Status text placed on a blue glow |
| `--acc-ink` | `#14120E` | Text on accent |
| `--ok` / `--danger` | `#86C39A` / `#FF6B5E` | Done / error |
| `--line` / `--edge` | white 7% / 22% | Dividers / outlines; input edges use 36% (3.6:1) |
| `--glow` | accent 32% | Lit objects only |
| `--pad` | 18px | Page side padding |
| `--ease-out`, `--t-med` | `cubic-bezier(.16,1,.3,1)`, 240ms | Standard motion |

### Type

- **Display:** `--fh` Barlow Condensed (self-hosted), 800, italic, uppercase, letter-spacing about .04em.
  - View titles: 2.75rem.
  - Sheet titles: 2.25rem.
  - Labels: `.lbl`, condensed italic caps, .8125rem, .12em tracking.
- **Body:** `--f` system sans. 16px minimum for anything you read or type into. `.mut` for secondary. Numbers use tabular figures.
- **Large text:** `html[data-text=large]` sets 18px. Pinch zoom stays off by the owner's choice, so this setting is the zoom path.

### Components

- **Primary button** (`.go`, `.sb .red`, `.btn-p`): blue gradient, 56px tall, radius 16, condensed italic caps, solid lip shadow. One per screen.
- **Secondary button** (`.sb button`): raised `--s2`/`--s3`, 54px tall.
- **Quiet link** (`#suNext:not(.red)`, `.ns-bk`): underlined body text for a way out ("Carry on here for now", "I have a backup").
- **Sheet** (`#sheet`): bottom sheet with an h3 title, a close X pinned at the top, and drag-to-close. Actions sit in a `.sb` row at the bottom, with the main action on the right.
- **Inputs** (`.inp`): 54px tall, radius 16, `--bg` fill with an inset edge, and a 2px accent edge on focus. Labels go above the field, never placeholders only.
- **Empty state** (`.empty`): one icon, one condensed title, one line saying what fills this space and how.
- **Toast** (`#toast`): one line, polite live region, no buttons.

## Data and food colours

These are not accents, so they never mark a button or a state.
- Macros: protein `#3BA1FF`, carbs `#5CCF8F`, fat `#FFC85A`. A bar that uses them carries the same colours as keys on its labels.
- Food drawings use the food's own colours (grilled chicken, green veg, red pepper) on a dark plate. The blue stays on the plate rim, where the neon light falls.

## Don'ts

- Don't add new accent colours, gradient text, glass panels, or side-stripe cards.
- Don't use emoji or unicode glyphs as icons: use `ic()` SVGs.
- Don't add supersets, turn on pinch zoom, lower the 18+ limit, or soften the crisis replies.
