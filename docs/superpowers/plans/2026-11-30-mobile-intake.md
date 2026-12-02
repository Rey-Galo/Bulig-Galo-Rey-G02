# Mobile Intake (Design D) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the three anonymous intake pages as design D: a chalk header, big tap targets and radio-based choices, with one layout at every width.

**Architecture:** A new `templates/cases/intake_base.html` overrides `{% block body %}` from `base.html`, the same way `auth_base.html` does. The three intake templates extend it. `IntakeForm` switches three fields to `RadioSelect`, and the form template renders its fields by hand. Styles go in a new "Intake" section of `static/css/bulig.css`. `static/js/bulig.js` gains two small progressive enhancements.

**Tech Stack:** Django 6.1 templates, Bootstrap 5.3.3 plus `bulig.css` tokens, and vanilla JS.

**Spec:** `docs/superpowers/specs/2026-11-30-mobile-intake-design.md`. The mockups are row D of the "Bulig Mobile Intake" canvas.

## Global Constraints

- Same URLs, views, validation and `intake_request_id` idempotency. `cases/views.py` does not change.
- The sent page shows no recipient name and nothing about the report. After the student picks an adult, no page shows that adult's name again.
- Use only the tokens already on `:root` (`--chalk`, `--paper`, `--manila`, and the rest) and a 4px radius. Manila is used only for the "current" marker: the progress segment, the fact bullets and the check mark.
- Touch targets are at least 44px tall. Text inputs use 17px or larger, so iOS doesn't zoom in.
- Everything works with JS off. All motion stays inside the existing `prefers-reduced-motion` guards.
- Content is capped at `40rem` at every width. There is no separate desktop layout.
- Tests: `venv/Scripts/python manage.py test cases --keepdb` (always `--keepdb`).
- The user commits and pushes. Each task ends with a checkpoint and a suggested commit message, not a commit.

## Review Focus

1. **Re-render after a failed submit.** The picked adult, language and topic stay checked. The text stays in the box. The "Please fix the errors below." banner and each field's error are visible in the new shell. (Task 2: banner test. Task 3: kept-values test.)
2. **No adult picked.** The page shows "This field is required." under the adult group instead of failing silently. (Task 3 test.)
3. **Language left alone.** Today the `<select>` already starts on Bisaya, so a student who never touches it can still send. The radios must keep that default. (Task 1 test.)
4. **Long school names at 320px.** "Demo Science High School of Cebu City" wraps inside its row and inside the "For … · change" line, with no sideways scroll. (Task 4 screenshot check.)
5. **Keyboard users on the hidden radios.** Pills and chips hide their `<input>`, so the focus ring must show on the visible `span`. (Task 4 manual tab-through.)

---

### Task 1: Radio widgets in `IntakeForm`

**Files:**
- Modify: `accounts/forms.py:17` (`BootstrapMixin`)
- Modify: `cases/forms.py` (`IntakeForm`)
- Test: `cases/tests.py` (new class `MobileIntakeTests(CaseTestBase)`)

**Interfaces:**
- Produces: `IntakeForm.recipient`, `.language_code` and `.category` use `forms.RadioSelect`. Every radio input has `class="form-check-input"`. The `category` choices are `Report.Category.choices + [('', 'Not sure')]` with `initial=''`. `language_code` has `initial=Report.Language.CEBUANO`.

- [ ] **Step 1: Write the failing tests** in `MobileIntakeTests`

```python
def form_page(self):
    return self.client.get(reverse('cases:intake_form', args=[self.school.pk]))

def test_choices_render_as_radios(self):
    html = self.form_page().content.decode()
    for name in ('recipient', 'language_code', 'category'):
        self.assertIn(f'type="radio" name="{name}"', html)
    self.assertNotIn('form-select', html)

def test_language_defaults_to_bisaya_and_topic_to_not_sure(self):
    form = self.form_page().context['form']
    self.assertEqual(form['language_code'].value(), 'ceb')
    self.assertEqual(form['category'].value(), '')

def test_not_sure_topic_still_saves_as_no_category(self):
    self.intake(category='')
    self.assertIsNone(Report.objects.get().category)
```

- [ ] **Step 2: Run and confirm they fail**

Run: `venv/Scripts/python manage.py test cases.tests.MobileIntakeTests --keepdb`
Expected: FAIL. `type="radio"` is missing and `language_code` has no initial value.

- [ ] **Step 3: Implement**

In `BootstrapMixin.__init__`, `RadioSelect` gets `'form-check-input'`, and `forms.Select` keeps `'form-select'`. In `IntakeForm`, add `widget=forms.RadioSelect` to the three fields, plus the `choices` and `initial` values from **Interfaces**. Leave `label_from_instance`, the labels and the help texts as they are.

- [ ] **Step 4: Run the whole `cases` suite**

Run: `venv/Scripts/python manage.py test cases --keepdb`
Expected: all pass. The existing `IntakeTests` still pass because they POST raw values.

- [ ] **Step 5: Checkpoint (user commits)**: `refactor: render intake choices as radio buttons`

---

### Task 2: Intake shell, danger notice and school page

**Files:**
- Create: `templates/cases/intake_base.html`
- Modify: `templates/cases/_danger_notice.html`, `templates/cases/intake_school.html`
- Modify: `static/css/bulig.css` (new `/* Intake */` section above the Motion block)
- Modify: `static/js/bulig.js`
- Test: `cases/tests.py` (`MobileIntakeTests`)

**Interfaces:**
- Produces `intake_base.html` with these blocks:
  - `{% block hero %}`: the chalk header contents under the shared top row;
  - `{% block content %}`: the paper area, inside `.intake-body` (max-width `40rem`);
  - the progress bar: each page sets `{% block step %}1{% endblock %}` (1, 2 or 3), and the shell marks that segment current and renders a `visually-hidden` line, "Part N of 3".
  The shared top row holds the "Bulig" wordmark (a link to `cases:intake_school`), an optional back link (block `back`), and `<a class="btn btn-onchalk" href="https://www.google.com/" data-leave-fast>Leave fast</a>`. The shell includes `partials/messages.html` at the top of the content area.
- CSS classes the later tasks reuse: `.intake-hero` (chalk field), `.intake-body`, `.intake-facts` (manila-square list, the same look as `.board-facts`), `.intake-progress` (`aria-hidden` 3-column grid, current segment `--manila`), `.sr-only` (use Bootstrap's `visually-hidden`, don't add a new class).
- `_danger_notice.html` keeps its copy. It adds `<a class="btn btn-danger-call" href="tel:911">Call 911</a>`.

- [ ] **Step 1: Write the failing tests**

```python
def test_school_page_has_call_and_leave_fast_links(self):
    response = self.client.get(reverse('cases:intake_school'))
    self.assertContains(response, 'href="tel:911"')
    self.assertContains(response, 'data-leave-fast')
    self.assertContains(response, 'Tell an adult you trust.')
    self.assertContains(response, self.school.name)

def test_invalid_submit_shows_banner_in_new_shell(self):
    response, _ = self.intake(original_text='short')
    self.assertContains(response, 'Please fix the errors below.')
    self.assertContains(response, 'data-leave-fast')
```

- [ ] **Step 2: Run and confirm they fail**

Run: `venv/Scripts/python manage.py test cases.tests.MobileIntakeTests --keepdb`
Expected: FAIL on `tel:911`, `data-leave-fast` and the headline.

- [ ] **Step 3: Implement the shell and the school page**

Use the copy from the D-School mockup:
- hero: h1 "Tell an adult you trust.", the lede, and the 3 facts;
- under "Pick your school", the schools as full-width `<a>` rows (min-height 64px) with an inline-SVG chevron;
- the empty-state copy stays the same.

The page sets `{% block step %}1{% endblock %}`.

- [ ] **Step 4: Add the leave-fast JS** in `bulig.js`

`[data-leave-fast]` click → `preventDefault()` + `location.replace(link.href)`.

- [ ] **Step 5: Run the `cases` suite.** Expected: all pass.

- [ ] **Step 6: Checkpoint (user commits)**: `feat: chalkboard intake shell and school picker`

---

### Task 3: Report form page

**Files:**
- Modify: `templates/cases/intake_form.html`
- Modify: `static/css/bulig.css` (Intake section: `.pick-card`, `.seg`, `.chips`, `.send-bar`)
- Modify: `static/js/bulig.js`
- Test: `cases/tests.py` (`MobileIntakeTests`)

**Interfaces:**
- Consumes: Task 1's radios and Task 2's `intake_base.html` blocks and classes.
- Produces: `<textarea ... data-count-min="20" data-count-max="5000">`, and in the sticky send bar `<p id="intake-count" aria-live="polite">At least 20 characters.</p>`. That no-JS text is what shows when the JS doesn't run. The counter JS finds the textarea by its data attributes and the output element by that id.

- [ ] **Step 1: Write the failing tests**

```python
def test_form_page_layout_hooks(self):
    html = self.form_page().content.decode()
    self.assertIn('<label for="id_original_text">What happened?</label>', html)
    self.assertIn('data-count-min="20"', html)
    self.assertIn(self.teacher.account.display_name, html)  # radio card name
    self.assertIn('Send report', html)

def test_missing_recipient_shows_error_under_group(self):
    response, _ = self.intake(recipient='')
    self.assertContains(response, 'This field is required.')

def test_failed_submit_keeps_choices_and_text(self):
    response, _ = self.intake(original_text='short one', language_code='tl', category='THREAT')
    html = response.content.decode()
    self.assertIn('short one</textarea>', html)
    self.assertRegex(html, r'value="tl"[^>]*checked|checked[^>]*value="tl"')
    self.assertRegex(html, r'value="THREAT"[^>]*checked|checked[^>]*value="THREAT"')
```

- [ ] **Step 2: Run and confirm they fail.** Expected: FAIL on the label markup and `data-count-min`.

- [ ] **Step 3: Implement `intake_form.html`** to match the D-Report mockup:
  - **Hero:** the h1 wraps `<label for="{{ form.original_text.id_for_label }}">What happened?</label>`, then "For {{ school.name }} · change" (the link is at least 44px tall). The page sets `{% block step %}2{% endblock %}`.
  - **Form order:** `non_field_errors`, hidden fields, the textarea, its help text, then the grey section.
  - **Grey section:**
    - recipient as a `<fieldset>` of `.pick-card` labels (`radio.tag`, then the name from `radio.data.value.instance.account.display_name` and the role from `.get_role_display`);
    - language as `.seg`;
    - category as `.chips`;
    - `_danger_notice.html`.
  - **Sticky `.send-bar`:** `#intake-count` plus `<button class="btn ..." type="submit" data-busy-label="Sending…">Send report</button>`.
  - Each group shows `field.errors` as `.invalid-feedback.d-block` and points `aria-describedby` at its help text.

- [ ] **Step 4: Add the counter JS** in `bulig.js`. On `input`, compute `len = textarea.value.trim().length`:
  - `len < min` → "`min − len` more to go";
  - otherwise → "`value.length` / `max`".
  Write the text into `#intake-count` and toggle a `.is-ready` class. Run it once on load, so a re-rendered form shows the right count.

- [ ] **Step 5: Run the `cases` suite.** Expected: all pass, including the old `test_rejects_short_text_and_non_recipient`.

- [ ] **Step 6: Checkpoint (user commits)**: `feat: thumb-friendly intake report form`

---

### Task 4: Sent page, then a visual and keyboard check of all 3 pages

**Files:**
- Modify: `templates/cases/intake_received.html`
- Modify: `static/css/bulig.css` (`.intake-done`: a full chalk page)
- Test: `cases/tests.py` (`MobileIntakeTests`)

**Interfaces:**
- Consumes: `intake_base.html` (the page sets `{% block step %}3{% endblock %}`) and `_danger_notice.html`.

- [ ] **Step 1: Write the failing test**

```python
def test_sent_page_is_generic(self):
    response, _ = self.intake()
    self.assertContains(response, 'Thank you for speaking up.')
    self.assertContains(response, 'Your report was sent.')
    self.assertNotContains(response, self.teacher.account.display_name)
    self.assertNotContains(response, TEXT)
```

- [ ] **Step 2: Run and confirm it fails** on "Thank you for speaking up.".

- [ ] **Step 3: Implement the page** with the D-Sent layout and generic copy:
  - h1 "Thank you for speaking up.";
  - the lede "Your report was sent. The adult you chose will read it and decide what to do next." This keeps the old `'Your report was sent'` assertion passing;
  - facts: "Only the adult you chose and the school head can see it." and "Bulig can't reply here. Visit the guidance office if you want to talk.";
  - the danger notice;
  - "Send another report".

- [ ] **Step 4: Run the full suite**

Run: `venv/Scripts/python manage.py test --keepdb`
Expected: all pass.

- [ ] **Step 5: Visual check.** Run `python manage.py runserver` and use the webapp-testing skill to screenshot all 3 pages at 320, 390 and 1280 px. Below about 500px, use a 390px iframe. Check that:
  - nothing scrolls sideways;
  - the long school name wraps (Review Focus 4);
  - Send stays at the bottom while scrolling;
  - the 1280px page looks deliberate, not stretched.

  Fix what the screenshots show.

- [ ] **Step 6: Keyboard and no-JS check.** Tab through the form: every pill, chip and card shows a visible focus ring (Review Focus 5). Turn JS off: the form still submits, the counter area shows the help text, and "Leave fast" still navigates.

- [ ] **Step 7: Checkpoint (user commits)**: `feat: chalkboard thank-you page for intake`
