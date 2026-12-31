import { parseVideoId } from '../lib/parseVideoId.js';

const form = document.getElementById('tool-form');
if (form) init(form);

function init(form) {
  const input = form.querySelector('#video-url');
  const errorEl = document.getElementById('tool-error');
  const pasteBtn = document.getElementById('paste-btn');
  const submitBtn = document.getElementById('submit-btn');
  const results = document.getElementById('results');
  const statusEl = document.getElementById('results-status');
  const idEl = document.getElementById('results-id');
  const watchLink = document.getElementById('results-watch');
  const cards = Array.from(results.querySelectorAll('[data-thumb]'));
  const errors = JSON.parse(form.dataset.errors);
  const status = JSON.parse(form.dataset.status);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let currentId = null;
  let runToken = 0;

  function setError(message) {
    errorEl.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    form.classList.add('has-error');
  }

  function clearError() {
    errorEl.textContent = '';
    input.removeAttribute('aria-invalid');
    form.classList.remove('has-error');
  }

  function setBusy(busy) {
    submitBtn.toggleAttribute('data-busy', busy);
    results.setAttribute('aria-busy', String(busy));
  }

  function scrollToResults() {
    // Only scroll if the results heading is below the visible area (mostly phones).
    const top = results.getBoundingClientRect().top;
    if (top > window.innerHeight * 0.75) {
      results.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function updateUrl(id) {
    const url = new URL(window.location.href);
    url.searchParams.set('url', id);
    window.history.replaceState(null, '', url);
  }

  function finish(found, token) {
    if (token !== runToken) return;
    setBusy(false);
    if (found === 0) {
      results.hidden = true;
      currentId = null;
      setError(errors.notFound);
      statusEl.textContent = '';
      return;
    }
    statusEl.textContent = found === 1 ? status.foundOne : status.foundMany.replace('{n}', String(found));
  }

  function showThumbnails(id) {
    const token = ++runToken;
    currentId = id;
    let pending = cards.length;
    let found = 0;

    idEl.textContent = id;
    watchLink.href = `https://www.youtube.com/watch?v=${id}`;
    statusEl.textContent = status.loading;
    results.hidden = false;
    setBusy(true);

    cards.forEach((card, index) => {
      const size = card.dataset.size;
      const label = card.dataset.label;
      const img = card.querySelector('img');
      const download = card.querySelector('[data-download]');
      const open = card.querySelector('[data-open]');
      const src = `https://img.youtube.com/vi/${id}/${size}.jpg`;

      card.hidden = false;
      card.classList.remove('is-ready');
      card.classList.add('is-loading');
      card.style.setProperty('--i', String(index));

      download.href = `/api/thumb?id=${encodeURIComponent(id)}&q=${size}`;
      download.setAttribute('download', `${id}-${size}.jpg`);
      open.href = src;

      const done = (ok) => {
        if (token !== runToken) return;
        card.classList.remove('is-loading');
        if (ok) {
          found += 1;
          card.classList.add('is-ready');
        } else {
          // Missing size: YouTube serves a 120x90 gray placeholder (or an error).
          card.hidden = true;
        }
        pending -= 1;
        if (pending === 0) finish(found, token);
      };

      img.onload = () => done(img.naturalWidth > 120);
      img.onerror = () => done(false);
      img.alt = `${label} thumbnail of YouTube video ${id}`;
      img.src = src;
    });
  }

  function handle(raw, { fromUser = true } = {}) {
    const value = (raw || '').trim();
    if (!value) {
      setError(errors.empty);
      input.focus();
      return;
    }
    const id = parseVideoId(value);
    if (!id) {
      setError(errors.invalid);
      if (fromUser) input.focus();
      return;
    }
    clearError();
    updateUrl(id);
    if (id !== currentId) showThumbnails(id);
    if (fromUser) scrollToResults();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    handle(input.value);
  });

  input.addEventListener('input', () => {
    if (form.classList.contains('has-error')) clearError();
  });

  // Auto-submit right after a native paste when it contains a valid link.
  input.addEventListener('paste', () => {
    setTimeout(() => {
      if (parseVideoId(input.value)) handle(input.value);
    }, 0);
  });

  // Paste button (Clipboard API). Hidden when the browser can't read the clipboard.
  if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
    pasteBtn.hidden = false;
    form.classList.add('has-paste');
    pasteBtn.addEventListener('click', async () => {
      try {
        const text = (await navigator.clipboard.readText()).trim();
        if (!text) {
          setError(errors.clipboardEmpty);
          input.focus();
          return;
        }
        input.value = text;
        handle(text);
      } catch {
        setError(errors.clipboardDenied);
        input.focus();
      }
    });
  }

  // Auto-fill from ?url=… (or ?v=…), e.g. savefast.shahinlab.cv/?url=https://youtu.be/ID
  const params = new URLSearchParams(window.location.search);
  const initial = params.get('url') || params.get('v');
  if (initial) {
    input.value = initial;
    handle(initial, { fromUser: false });
  }
}
