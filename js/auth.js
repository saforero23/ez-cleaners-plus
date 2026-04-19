/* ============================================================
   EZ CLEANERS PLUS — Auth + Profile Logic
   ============================================================
   Handles: sign-up, sign-in, sign-out, profile load/save,
   and dynamic navbar state for all pages.
   ============================================================ */

/* ── Helpers ── */
function authGetForm(id)  { return document.getElementById(id); }
function authShow(id)     { const el = document.getElementById(id); if (el) el.style.display = ''; }
function authHide(id)     { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
function authSetText(id, t){ const el = document.getElementById(id); if (el) el.textContent = t; }
function authSetErr(id, t) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = t;
  el.style.display = t ? 'block' : 'none';
}

/* ── Update navbar for logged-in state ── */
function updateNavForUser(user, profile) {
  // Desktop + mobile links labelled data-auth-link
  document.querySelectorAll('[data-auth-link]').forEach(el => {
    if (user && profile) {
      el.textContent = `👤 ${profile.first_name}`;
    } else {
      el.textContent = 'My Account';
    }
  });
}

/* ── Sign Up ── */
async function handleSignUp(e) {
  e.preventDefault();
  const btn = document.getElementById('signupBtn');
  authSetErr('signupError', '');

  const firstName = document.getElementById('signup_first_name').value.trim();
  const lastName  = document.getElementById('signup_last_name').value.trim();
  const phone     = document.getElementById('signup_phone').value.trim();
  const address   = document.getElementById('signup_address').value.trim();
  const email     = document.getElementById('signup_email').value.trim();
  const password  = document.getElementById('signup_password').value;
  const confirm   = document.getElementById('signup_confirm').value;

  if (!firstName || !lastName || !phone || !address || !email || !password) {
    authSetErr('signupError', 'Please fill in all fields.'); return;
  }
  if (password !== confirm) {
    authSetErr('signupError', 'Passwords do not match.'); return;
  }
  if (password.length < 8) {
    authSetErr('signupError', 'Password must be at least 8 characters.'); return;
  }

  btn.disabled = true;
  btn.textContent = '⏳ Creating account…';

  try {
    const { data, error } = await db.auth.signUp({ email, password });
    if (error) throw error;

    const userId = data.user.id;

    // Insert profile row
    const { error: profileError } = await db.from('profiles').insert([{
      id:         userId,
      first_name: firstName,
      last_name:  lastName,
      phone:      phone,
      address:    address
    }]);
    if (profileError) throw profileError;

    // Show success message
    authHide('authForms');
    authShow('authSuccess');
    authSetText('authSuccessName', firstName);

  } catch (err) {
    authSetErr('signupError', err.message || 'Sign-up failed. Please try again.');
    btn.disabled = false;
    btn.textContent = 'Create Account';
  }
}

/* ── Sign In ── */
async function handleSignIn(e) {
  e.preventDefault();
  const btn = document.getElementById('signinBtn');
  authSetErr('signinError', '');

  const email    = document.getElementById('signin_email').value.trim();
  const password = document.getElementById('signin_password').value;

  if (!email || !password) {
    authSetErr('signinError', 'Please enter your email and password.'); return;
  }

  btn.disabled = true;
  btn.textContent = '⏳ Signing in…';

  try {
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    if (error) throw error;

    // Load and display profile
    await loadAndShowProfile(data.user);

  } catch (err) {
    authSetErr('signinError', err.message || 'Sign-in failed. Please try again.');
    btn.disabled = false;
    btn.textContent = 'Sign In';
  }
}

/* ── Load profile and show profile section ── */
async function loadAndShowProfile(user) {
  const { data: profile, error } = await db.from('profiles').select('*').eq('id', user.id).single();
  if (error || !profile) return;

  // Fill profile form
  const f = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  f('profile_first_name', profile.first_name);
  f('profile_last_name',  profile.last_name);
  f('profile_phone',      profile.phone);
  f('profile_address',    profile.address);
  document.getElementById('profile_email_display').textContent = user.email;

  // Switch views
  authHide('authForms');
  authHide('authSuccess');
  authShow('profileSection');

  // Navbar
  updateNavForUser(user, profile);
}

/* ── Save profile ── */
async function handleSaveProfile(e) {
  e.preventDefault();
  const btn = document.getElementById('saveProfileBtn');
  authSetErr('profileError', '');
  authSetErr('profileSuccess', '');

  const { data: { user } } = await db.auth.getUser();
  if (!user) return;

  const updates = {
    first_name: document.getElementById('profile_first_name').value.trim(),
    last_name:  document.getElementById('profile_last_name').value.trim(),
    phone:      document.getElementById('profile_phone').value.trim(),
    address:    document.getElementById('profile_address').value.trim(),
    updated_at: new Date().toISOString()
  };

  if (!updates.first_name || !updates.last_name || !updates.phone) {
    authSetErr('profileError', 'First name, last name, and phone are required.'); return;
  }

  btn.disabled = true;
  btn.textContent = '⏳ Saving…';

  try {
    const { error } = await db.from('profiles').update(updates).eq('id', user.id);
    if (error) throw error;

    authSetErr('profileSuccess', '✅ Profile saved successfully!');
    updateNavForUser(user, updates);
  } catch (err) {
    authSetErr('profileError', err.message || 'Could not save. Please try again.');
  } finally {
    btn.disabled = false;
    btn.textContent = '💾 Save Changes';
  }
}

/* ── Sign Out ── */
async function handleSignOut() {
  await db.auth.signOut();
  authHide('profileSection');
  authShow('authForms');
  updateNavForUser(null, null);
}

/* ── Tab switching (Sign In / Sign Up) ── */
function initAuthTabs() {
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      const panel = document.getElementById(target);
      if (panel) panel.classList.add('active');
    });
  });
}

/* ── Bootstrap on DOMContentLoaded ── */
document.addEventListener('DOMContentLoaded', async () => {

  // Check existing session
  const { data: { user } } = await db.auth.getUser();

  if (user) {
    // Fetch profile for navbar update (all pages)
    const { data: profile } = await db.from('profiles').select('first_name').eq('id', user.id).single();
    if (profile) updateNavForUser(user, profile);

    // If on account page, show profile section
    if (document.getElementById('profileSection')) {
      await loadAndShowProfile(user);
    }
  }

  // Wire up forms (only on account.html)
  const signupForm = document.getElementById('signupForm');
  const signinForm = document.getElementById('signinForm');
  const profileForm = document.getElementById('profileForm');
  const signoutBtn  = document.getElementById('signoutBtn');

  if (signupForm)  signupForm.addEventListener('submit', handleSignUp);
  if (signinForm)  signinForm.addEventListener('submit', handleSignIn);
  if (profileForm) profileForm.addEventListener('submit', handleSaveProfile);
  if (signoutBtn)  signoutBtn.addEventListener('click', handleSignOut);

  initAuthTabs();
});
