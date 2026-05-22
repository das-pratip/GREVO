/* ============================================================
   Grevo — login.js
   Extracted from login.html inline script (MV3 CSP fix).
   Google SSO removed — not allowed in Chrome Extension pages.
   Guest mode writes grevo_user to localStorage and redirects.
   ============================================================ */

'use strict';

const USER_KEY = 'grevo_user';

/* ── If already logged in (guest or prior session), skip to dashboard ── */
(function checkExistingSession() {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY));
    if (user && (user.email || user.guest)) {
      window.location.replace('index.html');
    }
  } catch (_) {}
})();

/* ── Guest mode button ──────────────────────────────────────── */
document.getElementById('guestBtn').addEventListener('click', function () {
  localStorage.setItem(USER_KEY, JSON.stringify({
    name:    'Guest',
    email:   '',
    picture: '',
    guest:   true,
  }));
  window.location.replace('index.html');
});
