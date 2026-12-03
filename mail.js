(() => {
  const RECEIVER_URL = 'https://formsubmit.co/ajax/coordinator@martusoffice.com';
  const PREVIEW_NOTICE = 'This preview does not send messages yet. Your text is still here.';

  document.querySelectorAll('form[data-kind]').forEach((form) => {
    const submit = form.querySelector('button[type="submit"]');
    const status = form.querySelector('.form-status');
    const fallback = form.querySelector('.form-fallback');
    const initialLabel = submit.textContent;
    let sending = false;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!RECEIVER_URL) {
        status.textContent = PREVIEW_NOTICE;
        return;
      }
      if (sending) return;

      const submission = new FormData(form);
      submission.set('kind', form.dataset.kind);
      submission.set('_subject', 'MARTUS website: ' + (form.dataset.topic || form.dataset.kind));
      submission.set('_template', 'table');
      if (form.dataset.topic) submission.set('topic', form.dataset.topic);

      sending = true;
      submit.disabled = true;
      submit.textContent = 'Sending…';
      fallback.hidden = true;
      status.textContent = 'Sending… this can take up to a minute.';

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 90000);   // FormSubmit replied in 24-63 s when measured (iss-9ec5d1cb44); wait longer than the slowest reply
      try {
        const response = await fetch(RECEIVER_URL, {
          method: 'POST',
          body: submission,
          headers: { Accept: 'application/json' },
          redirect: 'error',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Submission was not confirmed');
        const reply = await response.json().catch(() => ({}));
        if (String(reply.success) !== 'true') throw new Error('Submission was not confirmed');

        submit.textContent = initialLabel;
        status.textContent = form.dataset.kind === 'subscription'
          ? 'Your update request was received.'
          : 'Your inquiry was received.';
      } catch {
        submit.textContent = 'Retry';
        status.textContent = 'We couldn’t confirm receipt. Your text is still here.';
        fallback.hidden = false;
      } finally {
        clearTimeout(timeout);
        sending = false;
        submit.disabled = false;
      }
    });

    form.noValidate = !RECEIVER_URL;
    submit.disabled = false;
  });
})();
