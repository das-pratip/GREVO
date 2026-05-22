/* ============================================================
   Grevo — auth.js
   - Auth guard (was inline script in index.html — moved here
     to comply with MV3 CSP: no inline scripts allowed)
   - Reads grevo_user from localStorage
   - Populates sidebar user info
   - Handles logout (Google SSO removed; not allowed in MV3)
   ============================================================ */

'use strict';

(function initAuth() {
  const USER_KEY = 'grevo_user';

  /* ── Auth guard: redirect to login if no valid session ───── */
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem(USER_KEY));
  } catch (_) {}

  if (!user || (!user.email && !user.guest)) {
    window.location.replace('login.html');
    return;
  }

  /* ── Populate sidebar user info ─────────────────────────── */
  const nameEl   = document.getElementById('userName');
  const emailEl  = document.getElementById('userEmail');
  const avatarEl = document.getElementById('userAvatar');

  if (nameEl)  nameEl.textContent  = user.guest ? 'Guest User' : (user.name  || 'Eco User');
  if (emailEl) emailEl.textContent = user.guest ? 'Guest mode' : (user.email || '');

  if (avatarEl) {
    // Initials fallback only (no Google picture fetch — CSP blocks external images)
    const initials = user.guest
      ? '👤'
      : (user.name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    avatarEl.textContent = initials;
  }

  /* ── Logout button ──────────────────────────────────────── */
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem(USER_KEY);
      window.location.replace('login.html');
    });
  }

})();
