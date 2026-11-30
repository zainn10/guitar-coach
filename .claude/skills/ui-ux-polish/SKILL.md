---
name: ui-ux-polish
description: Design rules and polish techniques for making an app or web page look deliberate and premium instead of flat and generic. Use whenever designing, redesigning, reviewing or polishing any user interface (web app, mobile web, dashboard, landing page, component), when the user says a screen "looks flat", "looks generic", "looks cheap", asks for a UI/UX pass, a redesign, a design review, or "make it look better". Also use it for animation, transitions, micro-interactions and "make it feel alive/smoother" requests. Covers three composition rules (layers/depth, one tappable accent colour, extreme size contrast), ten CSS polish techniques (concentric radius, alpha borders, OKLCH palettes and gradients, matched icon weight, masked scroll edges, blurred icon swaps, dark-mode depth, dynamic viewport units, multiply blending), 19 principles of UX and motion (exaggeration, origin awareness, staggering, squash and stretch, rubber banding, Doherty threshold, anticipation, Fitts's law, easing, Hick's law, follow-through, arcs, Von Restorff, timing, interruptible motion, secondary action, solid drawing, frequency of use, peak-end rule), and a verification routine (screenshots in both themes and widths, hover-contrast sweep).
---

# UI/UX polish

Three parts: **three composition rules** (how a screen is arranged), **ten polish techniques** (CSS
details that separate "fine" from "crafted") and **19 UX and motion principles** (how things move and
respond). Then **verify** everything in real screenshots.

Before changing anything, look: screenshot every page (light + dark, desktop ~1280 px + phone ~390 px)
so you have a "before" to compare against. Never judge a design from the code alone.

## Part 1: three composition rules

### 1. Think in planes: back, middle, top
A screen feels flat when everything sits on one plane (a stack of equal white cards). Give it depth:
- **Back:** big type: a huge, faint word or number (the page's subject, a stage number, a product name)
  set behind everything, low contrast (about 4–8% of the text colour), `aria-hidden="true"`.
- **Middle:** the subject: the main picture, diagram or product, on a raised card or cut-out.
- **Top:** the action: the main button, overlapping the edge of the middle layer (e.g. half over the
  bottom edge of the hero card).
- **The overlap is what makes it feel deep.** Let layers cross each other slightly: a card tilted a
  degree or two, a button straddling an edge, a picture breaking out of its box.
- Use it where it helps: the hero of each page and page headers. Don't layer every element, and never
  put the background word behind body text so it hurts readability.

### 2. One accent colour, and it only means "you can tap this"
- Pick **one** accent colour. Use it for **every** interactive thing (filled main buttons, outlined or
  text secondary buttons, links, selected tabs and choices, the arrow on tappable cards, focus rings)
  and for **nothing else**.
- Everything else is ink on paper: near-black, greys and white (inverted in dark mode). Tags, headings,
  icons, stat numbers, progress bars, charts and decorative bits all go neutral.
- **Exceptions are only for colour that carries meaning the user needs:** status (green = success,
  amber = unsure/warning, red = error/danger), data categories in charts or diagrams, brand marks.
  Keep those confined to where they mean something. Destructive or safety buttons (Stop, Delete) may
  stay red.
- Choose an accent that can't be confused with any meaning colour already in use (check hue distance
  from every status/category colour), with WCAG AA contrast as text and behind text, in both themes.
- Tappable must not depend on colour alone: also give it a shape (button), underline or arrow.
- Disabled = neutral grey, never a faded accent.

### 3. Extreme size contrast
- On each screen, **one** thing is huge (display size, ~3–5rem or a hero visual). Everything else is
  small (body ~1rem, small ~0.85rem). **Nothing in between.**
- Define a type scale with big jumps and delete the middle sizes. Typical: display `clamp(2.5rem, 6vw,
  4.5rem)`, body `1rem`, small `.85rem`, plus at most one heading size for long-form text.
- Secondary content (stats, filters, secondary actions) becomes a quiet small row or section under the
  hero, not equal-weight cards beside it.
- Use rem units so the user's text-size settings still scale everything.

## Part 2: ten polish techniques

1. **Concentric radius.** A nested element's corner radius = parent radius − the padding between them
   (minimum ~4–8px). Otherwise the curves don't run parallel and look off. Define radius and padding as
   tokens: `--r-card: 24px; --pad-card: 16px; --r-nested: max(8px, calc(var(--r-card) - var(--pad-card)));`
2. **Alpha borders.** Use translucent borders instead of solid grey hex, so they blend on any surface
   (cards on cards, tinted panels, dark mode):
   `--line: color-mix(in oklch, var(--fg) 12%, transparent);`
3. **OKLCH palettes.** Define colours in `oklch(L C H)` so equal L really looks equally bright (HSL's
   "50% lightness" yellow is far brighter than its blue). Keep L even across a palette; vary H. Check
   AA contrast after.
4. **OKLCH gradients.** Interpolate gradients in OKLCH to avoid the muddy grey middle:
   `linear-gradient(in oklch, #2563eb, #e8741c)`.
5. **Matched icon weight.** Icon stroke width should match the weight of the text beside it (thin icons
   next to bold labels look broken; e.g. stroke 1.5 with regular text, ~2–2.4 with semibold). Replace
   emoji used as UI icons with line icons, or force text presentation (`font-variant-emoji: text`).
6. **Masked edges.** Horizontally scrolling areas fade out at the edge that has more content, so users
   know to scroll: `mask-image: linear-gradient(to right, #000 85%, transparent);`. Better: only on the
   side that actually overflows (scroll-driven animation on `scroll-timeline`, or toggle classes from
   JS). Never fade content that doesn't overflow.
7. **Blurred icon swaps.** When an icon/label swaps (Play ⇄ Stop, Copy → Copied), crossfade with a
   brief blur (~150–200 ms: `filter: blur(4px); opacity: 0` → `blur(0); opacity: 1`). Stack both
   states in one grid cell so the button keeps the larger width and **never changes size**. Respect
   `prefers-reduced-motion`.
8. **Dark-mode depth.** Shadows barely show on dark backgrounds. In dark mode, raised layers get
   progressively **lighter surfaces** (e.g. page L 15% → card 21% → raised 25% → popover 29%). Keep
   shadows for light mode, or very faint in dark.
9. **Dynamic viewport units.** On mobile, `100vh` hides content behind the browser toolbars. Use
   `min-height: 100vh; min-height: 100dvh;` (fallback first), or `svh` for "always visible" sizing.
10. **Multiply blending.** Product or photo images with white backgrounds: `mix-blend-mode: multiply`
    in **light mode only**, so the white melts into the card. Never in dark mode (the image would go
    black); there, frame the image on a light mat instead.

## Part 2b: 19 principles of UX and motion

Motion should explain what happened, never decorate. Every animation must respect
`@media (prefers-reduced-motion: reduce)` (switch to an instant change or a plain fade), must never shift
the layout or move a control the user is about to press, and must never block input.

**Shared motion tokens** (define once, reuse everywhere):
```css
:root {
  --ease-out: cubic-bezier(.22, 1, .36, 1);       /* things arriving: fast start, gentle stop */
  --ease-in-out: cubic-bezier(.65, 0, .35, 1);    /* things moving across the screen */
  --ease-spring: cubic-bezier(.34, 1.56, .64, 1); /* small overshoot: follow-through */
  --t-micro: 120ms;  /* press feedback, hovers */
  --t-short: 200ms;  /* toggles, small reveals */
  --t-medium: 320ms; /* panels, cards expanding */
  --t-long: 500ms;   /* page-level or celebratory moments only */
}
```

1. **Exaggeration.** Feedback must be big enough to notice: a wrong answer shakes, success pops. Keep it
   short (≤ 400 ms) and proportional; never exaggerate an *uncertain* result (show it calmly).
2. **Origin awareness.** Things grow out of what was tapped (set `transform-origin` to the trigger, or use
   the View Transitions API / FLIP from the trigger's rect). Menus open from their button, details expand
   from their header.
3. **Staggering.** When a list or grid appears, items arrive one after another with a small delay
   (30–50 ms each, cap the total at ~300 ms; `animation-delay: calc(var(--i) * 40ms)`). Only on first
   appearance, not on every re-render.
4. **Squash and stretch.** Pressed things give a little (`:active { transform: scale(.97) }`, toggles
   stretch slightly while sliding). Transform only, so layout never moves.
5. **Rubber banding.** Dragging or scrolling past a limit resists and springs back (native
   `overscroll-behavior` where possible; custom drags: move at ~⅓ speed past the edge, spring back).
6. **Doherty threshold.** Respond within 400 ms. Acknowledge every action immediately (pressed state,
   "Listening…", a skeleton/placeholder), even if the result takes longer. Use optimistic UI where safe.
7. **Anticipation.** A brief wind-up tells users what's about to happen: a count-in before a timed take, a
   button that dips before launching, a card that lifts before it moves.
8. **Fitts's law.** Frequent and important targets are big and close to where the hand or cursor already
   is (≥ 44 px on touch; primary action at the bottom on phones). Dangerous actions are smaller and away
   from common ones.
9. **Slow in, slow out.** Nothing starts or stops instantly: use easing (`--ease-out` for arriving,
   `--ease-in-out` for moving). Never `linear` for UI movement (fine for progress and rotations).
10. **Hick's law.** More choices = slower decisions. Show the one recommended action prominently; tuck
    the rest away (progressive disclosure, "more options").
11. **Follow-through.** Things settle instead of stopping dead: a tiny overshoot on success ticks, badges
    and toggles (`--ease-spring`).
12. **Arcs.** Things travelling across the screen move along a curve, not a straight line (animate x and y
    with different easings, or `offset-path`).
13. **Von Restorff effect.** The item that differs is the one remembered: make the recommended plan, the
    next step or the key number visually distinct, and only one per view.
14. **Timing.** Duration matches distance and importance: micro 100–150 ms, small 200 ms, panels ~300 ms,
    celebrations ≤ 500–800 ms. Exits are faster than entrances.
15. **Interruptible motion.** Users can change their mind mid-animation: use CSS transitions (they
    reverse from where they are) rather than fire-and-forget keyframes for state toggles; never lock input
    while something animates.
16. **Secondary action.** A small supporting motion reinforces the main one: an icon that reacts to sound
    level while recording, a count that ticks up while a bar fills. Subtle and never distracting.
17. **Solid drawing.** Give flat UI some physical depth: a hero card tilts a few degrees toward the cursor
    (`perspective` + `rotateX/rotateY`, max ~6°, only on `(hover: hover) and (pointer: fine)`), with light
    and shadow consistent with the layers rule.
18. **Frequency of use.** Order navigation and actions by how often they're used; the most frequent are
    one tap away and in the same place every time. Rare settings live deeper.
19. **Peak-end rule.** People remember the best moment and the ending. Make achievements feel like an
    achievement (a short celebration: confetti burst, a tick with follow-through, a summary of what was
    done) and end sessions on a positive note. Keep it brief and skippable.

## Part 3: guardrails (don't break the app while polishing)

- **Restyle, don't re-engineer.** A visual pass shouldn't change behaviour, content or data logic.
- **No layout shift.** Controls must not move when labels change, animations run or results appear:
  fix widths, reserve space, stack swap states.
- **Specificity traps.** Generic `:hover`/`:focus` rules (e.g. `.btn:hover:not(:disabled)`) can
  override special buttons (`.btn.stop`, `.btn.danger`) and wash them out. Give every coloured
  variant its own `:hover` rule that keeps its background and text colour.
- **Accessibility:** AA contrast everywhere (4.5:1 text, 3:1 large text and UI parts), visible focus
  outlines, hit targets ≥ 44 px on touch, keyboard and assistive tech still work.
- **Both themes, all widths:** light and dark (including any manual theme toggle), 360 px phones to
  1440 px laptops, no horizontal page scroll, user text-size setting still works.
- **Security/performance:** don't pull in web fonts, CDNs or images from the internet unless the
  project already allows it (check any Content-Security-Policy). Prefer the system font stack.

## Part 4: verify (always)

1. Build and screenshot every page: light + dark × desktop + phone, plus key states (empty/first run,
   loading, an open dialog or check, error/success results). Playwright works well
   (`chromium.launch()`, `colorScheme: 'dark'`, viewport per width; seed localStorage for realistic data).
2. For motion: record or step through key interactions (Playwright `page.clock`, or screenshots at
   several moments), check reduced-motion mode, and confirm nothing moves the layout.
3. Look at each screenshot critically against the three rules: one huge thing? accent only on
   tappables? depth where it matters? Iterate until it's clean.
4. Run the hover-contrast sweep (`scripts/hover-contrast.cjs` in this skill): it hovers every visible
   button/link on each page in both themes and flags any whose text contrast drops below 3:1 (this
   catches the specificity trap above). Usage:
   `node .claude/skills/ui-ux-polish/scripts/hover-contrast.cjs <url-or-file-base> page1 page2 …`
5. Check for overflow at phone width (`document.documentElement.scrollWidth > innerWidth`).
6. Run the project's type-check and tests. A redesign must leave them all passing.
7. Report: what changed per page, the accent and type scale chosen, which techniques were applied
   where, anything skipped and why, and the before/after screenshot paths.
