/* global window, document */
// Runs before styles and React to avoid flashing the wrong saved theme.
(function () {
  var preference = 'system';
  try {
    var saved = localStorage.getItem('earth.theme');
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch {
    // Storage may be disabled; use the system preference.
  }
  var theme =
    preference === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : preference;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
