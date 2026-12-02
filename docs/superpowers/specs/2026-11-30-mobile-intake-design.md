# Mobile-friendly student intake (design D)

Date: 2026-11-30. Mockups: the "Bulig Mobile Intake" design canvas, row D.

## Goal

Make the three anonymous intake pages easy to use on a phone, with one layout at every width.
Same URLs, views, form fields and validation. The changes are markup, CSS and a little JS.

## Decisions

- **One layout everywhere.** Intake gets its own shell, `templates/cases/intake_base.html`. It overrides
  `{% block body %}` the same way `auth_base.html` does. A full-width chalk header holds the content, which is
  capped at 40rem.
- **"Leave fast"** appears in the chalk header on all 3 intake pages. It is a plain `<a href="https://www.google.com/">`.
  In `bulig.js` it also calls `location.replace`, so the current page leaves the history and Back skips it.
  Limitation: earlier Bulig pages, such as the school list, stay in the browser history.
- **The sent page stays generic.** It shows no recipient name and nothing about the report (see the comment on
  `intake_received`). The report page shows no picked-adult name after the student picks one.
- **The danger notice** (`_danger_notice.html`) gets a real `tel:911` button. It keeps its copy.
- **Progress bar:** 3 parts (school, write, sent), decorative and `aria-hidden`. A visually hidden line says
  "Part N of 3".

## Pages

1. **Pick school**: chalk hero "Tell an adult you trust." with 3 facts, then the danger notice. On paper below it,
   full-width 64px school rows with a chevron. The empty state copy is unchanged.
2. **Write report**: chalk header with h1 "What happened?" (the label for the textarea) and "For {school} · change".
   Then the textarea first, with a live counter. Below it:
   - recipient as radio cards (name + role);
   - language as 3 segmented pills;
   - category as optional chips with "Not sure" as the default;
   - the danger notice.
   A sticky chalk bar holds the counter status and "Send report". Field errors render under each group.
3. **Sent**: full chalk page with a check mark, "Thank you for speaking up.", a generic "what happens next" list,
   the tel button and "Send another report".

## Form changes (`cases/forms.py`)

- `recipient`, `language_code`, `category` use `forms.RadioSelect`. `category`'s empty choice is labelled "Not sure"
  and is the initial value. `label_from_instance` stays the same for error and fallback text. The cards read the
  name and role from the choice instance.
- `BootstrapMixin`: `RadioSelect` gets `form-check-input` (today it wrongly gets `form-select`).

## JS (`static/js/bulig.js`, progressive)

- A counter for `textarea[data-count-min]`. It updates "N more to go" / "N / 5000" in an `aria-live` element.
- Leave fast: `[data-leave-fast]` click → `location.replace(href)`.
- Without JS, everything still works. The counter text is replaced by the static help text.

## Tests (`cases/tests.py`)

The existing intake tests must still pass. New checks:
- the school page has the `tel:911` link and the leave-fast link;
- the form page renders the recipient as radio inputs;
- the sent page does not contain the recipient's name.

## Out of scope

Staff pages, the auth pages, a multi-step wizard, an error-state mockup, and a stronger quick exit (for example,
wiping history).
