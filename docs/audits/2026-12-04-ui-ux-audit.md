# Bulig UI/UX audit (2026-12-04)

Method: `frontend-taste` skill, Operate mode (app UI) plus the student intake flow. Every page was
rendered locally against the shared Supabase DB at 1440, 768 and 390 px. Each finding below was seen
in a screenshot or measured in the DOM. The run was read-only: nothing was submitted that writes data.

Not covered: the Django admin beyond its index page, dark mode (the app has none), real devices
(the phone checks used Chromium mobile emulation only), and the 768 px renders, which were captured
but only skimmed.

## Critique (from the screenshots)

```
ROUND 1
Seen in one second: the chalk-green bar and a white panel with a number strip (app); the green
  "Tell an adult you trust." board (intake).
Idea: the guidance office's chalkboard. Chalk green is the frame, and manila marks "you are here"
  (nav marker, progress step, selection).
Live thing: the intake flow (pick school, write, send), with "Leave fast" and "Call 911" always in reach.
Layout words: auth=split / intake=single column / dashboards=strip+panel / cases=table / case=2-col / profile=identity+facts
Scores: design 7 · usability 6.5 · creativity 7 · content 8 → 6.95, capped to 6.0
Caps applied: "anything broken in a screenshot" (≤6.0). On a phone, the tables hide columns
  and the membership "Leave" button off the right edge.
Top three problems:
1. Tables on a phone (cases-m, memberships-m, platform-dash-m): the case queue is 593px wide in a
   390px screen. Case IDs break mid-word ("DEMO- / NHS- / A72B5490"), and Severity, Owner and
   Acknowledge-by sit off-screen. On My schools the "Leave" button is cut off.
   Fix: under 576px, turn the rows into stacked blocks (case number + status on line 1, school +
   date on line 2), and keep case numbers on one line.
2. Case queue filter (cases-d): the two selects stack full width (372px each), and "Filter" drops
   onto a third row, so the panel head is 3 rows tall beside a one-word heading.
   Fix: put the selects in one row at auto width (`.panel-head form .form-select { width: auto; }`).
3. Holes in the number strip (staff-dash-m, platform-dash-m): 3 or 5 counts in a 2-column grid leave
   an empty grey cell. Fix: make the last odd tile span both columns on narrow screens.
```

The identity holds up: chalk green, a paper ground, manila only for "current", a 4px radius, tone
steps instead of borders. There are no eyebrows, gradients, glass or emoji icons. The intake flow is
the strongest part (one 40rem column, 44px+ targets, a sticky send bar, "Leave fast" replacing history).

## Technical audit

| # | Dimension | Score | Key finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 3 | Form errors point `aria-describedby` at an id that does not exist; unchecked radios/checkboxes ~1.3:1 |
| 2 | Performance | 3 | Full Bootstrap CSS from CDN for a small app; no images, motion is cheap |
| 3 | Theming | 3 | Good token layer; ~12 one-off hex values (manila tint repeated 3x) |
| 4 | Responsive | 2 | Tables overflow on phone; the app bar wraps "Log out" onto its own row |
| 5 | Implementation integrity | 3 | Coherent system; staggered page-load motion on every app page, nine font sizes on one page |
| **Total** | | **14/20** | **Good**: fix responsive first |

**Integrity verdict: pass.** The system is product-specific (chalkboard/manila, intake safety
controls, plain copy in the product's own voice), and the tokens are used almost everywhere. The
gaps are on phones and in a few repeated shortcuts, not in the direction.

Contrast measured from the tokens (all pass AA): ink-soft/paper 6.66, chalk-ink-soft/chalk 7.31,
danger/danger-tint 5.98, field-line/white 3.41 (field border, needs 3:1), manila tag 8.56.

### P1: fix before release

- **[P1] Form errors not linked to their field.** `templates/forms/bootstrap.html:15`. Django 6
  renders `aria-describedby="id_password_error"` on an invalid input, but the template prints the
  error `<div>` without that id. Screen readers move to the field and never hear the error. This
  affects every form that uses `{{ form }}`: login, register, profile, membership, and the case forms.
  WCAG 1.3.1 / 3.3.1. Fix: wrap the errors in `<div id="{{ field.auto_id }}_error">…</div>`, the way
  `intake_form.html` already does.
- **[P1] Unchecked radios/checkboxes are almost invisible.** `.form-check-input` keeps Bootstrap's
  `#dee2e6` border (≈1.3:1 on white). You can see it on the intake "Who should read this?" cards
  (report-form-m) and on the "Receive student reports" checkbox. WCAG 1.4.11 needs 3:1.
  Fix: `.form-check-input { border-color: var(--field-line); }`.
- **[P1] Tables break on phones** (cases, memberships, platform newest accounts, division table).
  The details are in Critique problem 1. A sideways scroll inside a panel reads as cut off, and the
  "Leave" action is hidden off-screen. Fix: stacked rows under 576px; `white-space: nowrap` on case numbers.

### P2: next pass

- **[P2] Case-queue filter layout.** `case_list.html:10`. The details are in Critique problem 2.
- **[P2] Mobile app bar.** `bulig.css` (`@media max-width 767.98px`). "Log out" wraps onto a third
  row under the nav, right-aligned, and is 34px tall. Fix: keep it in row 1 next to the wordmark
  (move `.who` before the nav in source order, or give the nav `order: 3` and `.who` `order: 2`).
- **[P2] Number-strip holes on phones.** The details are in Critique problem 3.
- **[P2] Page-load stagger on every app page.** `bulig.css`: `.page > *` and `.tally > div` rise in
  sequence on every navigation. Operate surfaces should load straight into the task; this is the
  "same fade-up on every block" tell. Keep the auth-board wipe (the one signature move), the
  invalid-field nudge and the alert drop; remove the page and tally stagger.
- **[P2] Dashboard lists drift from the tables.** `dashboard_staff.html:26,41`. "Open cases" and
  "Your schools" are bulleted lines joined with middle dots. On a phone the status tag and "·" wrap
  onto separate lines. Fix: reuse the case table's columns (number, status, school) as a compact
  list, without bullets or dots.
- **[P2] Font-size sprawl.** The case detail uses 9 sizes (14, 14.4, 14.9, 16, 17, 17.6, 20, 22.4,
  32px), from Bootstrap `.small`, `.btn-sm`, `.form-text` .9rem, `.invalid-feedback` .95rem and
  `.report-text` 1.1rem. Fix: settle on about 5 steps (14 / 17 / 20 / 22 / 32) and map the helpers to them.
- **[P2] No focus on the first error after a failed submit.** After a server-side error the page
  reloads with focus at the top. Fix: in `bulig.js`, focus the first `[aria-invalid="true"]` on load.
- **[P2] Case number breaks mid-ID in the h1 on phones** ("Case DEMO- / NHS-A72B5490"). Fix:
  `<span class="text-nowrap">` around the number.

### P3: polish

- Small targets on phones: `.btn-sm` (41px), "Log out" (34px), filter selects (38px). They pass
  WCAG 2.5.8 (24px) but miss the 44px guideline.
- Division table: number columns are left-aligned with proportional figures. Right-align them and
  add `font-variant-numeric: tabular-nums`.
- Intake send bar: `margin: 0 -1rem` makes it 16px wider than the column on desktop, so its edges
  miss the column edges.
- Hard-coded colours: `#f3e3b8`/`#4d3a0c` (repeated 3x), `#d6dfd9`, `#c9d4cd`, `#16302a`,
  `#861d18`, `#3d5d51`, `#dbe8e0`, `#f7f9f7`. Make tokens for the manila tint pair at least.
- Inline `style="max-width: …"` on three panels (`profile.html`, `profile_edit.html`,
  `membership_form.html`). Use one `.panel-narrow` class.
- The reduced-motion rule kills every animation, including the busy spinner. The "Saving…" label
  still shows, so this is minor. Exempt `.spinner-border` or slow it down instead of stopping it.

## Positive findings

- Contrast passes AA on every text token pair measured.
- Intake: 44px+ targets, the h1 is the textarea's label, `autocomplete="off"` on the report,
  "Leave fast" uses `location.replace`, and "Call 911" stays in reach.
- `prefers-reduced-motion` is respected everywhere, and the motion uses only transform, opacity and clip-path.
- Browser surfaces are themed: `::selection`, `accent-color`, `caret-color`, underline offset.
- Empty states teach the next step ("Join a school", "Don't see your school?").
- The 403/404 pages explain *why*, in the product's voice.

## Recommended order

1. **[P1] Direct fix:** error ids in `forms/bootstrap.html`, plus the radio/checkbox border token.
2. **[P1] Direct fix:** stacked table rows on phones, plus nowrap on case numbers.
3. **[P2] `quieter`:** remove the page/tally stagger.
4. **[P2] Direct fix:** filter row, mobile app bar, tally span, dashboard lists, first-error focus.
5. **[P2] `polish`:** type scale down to ~5 sizes, colour tokens, the P3 items.

Re-run this audit after the fixes.

## Side note (not UI)

While capturing screenshots, the Supabase session pooler hit `EMAXCONNSESSION` (15 clients). The
cause is `CONN_MAX_AGE = 60` plus the threaded `runserver`: each request thread keeps its own
connection for 60s. Render shares the same pool, so a busy local session can starve the live site.
`runserver --nothreading` avoids it locally.
