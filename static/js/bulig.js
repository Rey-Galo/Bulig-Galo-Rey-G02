// Small progressive enhancements. Every page works the same with this file missing.
(() => {
  // Busy state on submit: stops double posts and shows the request is going.
  document.querySelectorAll('button[data-busy-label]').forEach((btn) => {
    const idle = btn.innerHTML;
    btn.form.addEventListener('submit', () => {
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = '<span class="spinner-border" aria-hidden="true"></span>' + btn.dataset.busyLabel;
    });
    // Restore when the page comes back from the back/forward cache.
    addEventListener('pageshow', (e) => {
      if (e.persisted) {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        btn.innerHTML = idle;
      }
    });
  });

  // After a failed submit the page reloads at the top: take keyboard and screen-reader users to the first error.
  document.querySelector('[aria-invalid="true"]')?.focus();

  // Live character count for the intake report; without JS the static hint stays.
  const text = document.querySelector('textarea[data-count-min]');
  const out = document.getElementById('intake-count');
  if (text && out) {
    const min = Number(text.dataset.countMin);
    const max = Number(text.dataset.countMax);
    const update = () => {
      const left = min - text.value.trim().length;
      out.textContent = left > 0 ? `${left} more to go` : `${text.value.length} / ${max}`;
      out.classList.toggle('is-ready', left <= 0);
    };
    text.addEventListener('input', update);
    update();
  }

  // Leave fast: replace this page in history so Back skips it. Earlier Bulig pages stay in history.
  document.querySelectorAll('[data-leave-fast]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      location.replace(link.href);
    });
  });
})();
