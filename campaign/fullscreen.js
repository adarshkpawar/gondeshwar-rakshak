// Load before the 3D bundle so a tap on the loading screen also counts.
(() => {
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const active = () => document.fullscreenElement || document.webkitFullscreenElement;
  const display = matchMedia('(display-mode: fullscreen)');
  const controls = document.querySelectorAll('[data-fullscreen]');
  const supported = request && exit &&
    (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
  const notice = document.getElementById('screenNotice');
  let noticeTimer;
  function sync() {
    // An installed game may already fill the display without an API session.
    const inApp = !active() && (display.matches || navigator.standalone);
    for (const button of controls) {
      button.hidden = !supported || !!inApp;
      button.setAttribute('aria-pressed', String(!!active()));
    }
  }
  function blocked() {
    notice.textContent = root.lang === 'mr'
      ? 'या ब्राउझरमध्ये पूर्ण स्क्रीन उपलब्ध नाही.'
      : 'Fullscreen is unavailable in this browser.';
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => notice.hidden = true, 3000);
  }
  async function change(manual) {
    try {
      if (active()) {
        if (manual) await exit.call(document);
      } else if (!display.matches && !navigator.standalone) {
        await request.call(root, {navigationUI:'hide'});
      }
      notice.hidden = true;
    } catch {
      // A denied automatic request must never interrupt the original tap.
      if (manual) blocked();
    }
    sync();
  }
  sync();
  if (!supported) return;
  for (const name of ['fullscreenchange','webkitfullscreenchange'])
    document.addEventListener(name, sync);
  display.addEventListener?.('change', sync);
  // Consume the automatic attempt once, even if the first tap was the toggle.
  // After Escape or a system swipe, only an explicit request can re-enter.
  let first = true;
  document.addEventListener('click', event => {
    if (!event.isTrusted) return;
    const manual = !!event.target.closest?.('[data-fullscreen]');
    if (first || manual) {
      first = false;
      change(manual);
    }
  }, true);
})();
