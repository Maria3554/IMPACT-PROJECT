(function () {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const frame = $('#naFrame');
  const persona = $('#personaSelect');
  const signInRole = $('#signinRole');
  const signedInKey = 'na-hub-signed-in';
  const roleKey = 'na-hub-role';
  const stateKey = 'na-proto-v1';
  const base = '../prototypes/na-portal/';
  const roles = {
    learner: { label: 'Learner', home: 'my-training.html', nav: [
      ['my-training.html', '▣', 'My Training'], ['index.html', '⌕', 'Courses'], ['redeem-key.html', '◇', 'Redeem a key'],
      ['stakeholder-walkthrough.html', '☷', 'Stakeholder walkthrough']
    ] },
    purchaser: { label: 'Purchaser', home: 'index.html', nav: [
      ['index.html', '⌕', 'Courses'], ['order-detail.html', '▣', 'My orders'], ['onsite-request.html', '⌂', 'On-site training'],
      ['stakeholder-walkthrough.html', '☷', 'Stakeholder walkthrough']
    ] },
    trainer: { label: 'Trainer', home: 'trainer-dashboard.html', nav: [
      ['trainer-dashboard.html', '▣', 'My classes'], ['index.html', '⌕', 'Browse courses'], ['admin-class-editor.html', '+', 'Schedule a class'],
      ['stakeholder-walkthrough.html', '☷', 'Stakeholder walkthrough']
    ] },
    admin: { label: 'Training Administrator', home: 'admin-dashboard.html', nav: [
      ['admin-dashboard.html', '▣', 'Dashboard'], ['admin-courses.html', '▤', 'Courses'], ['index.html', '⌕', 'Browse courses'],
      ['admin-class-editor.html', '+', 'Schedule a class'], ['admin-bookings.html', '▣', 'Bookings & orders'],
      ['admin-keys.html', '◇', 'Activation keys'], ['admin-trainers.html', '♙', 'Trainers'],
      ['admin-users.html', '♧', 'Users'], ['admin-reports.html', '▥', 'Reports'], ['admin-notifications.html', '♢', 'Notifications'],
      ['stakeholder-walkthrough.html', '☷', 'Stakeholder walkthrough']
    ] }
  };
  let currentRole = 'learner';
  let signedIn = false;
  let pendingPage = null;
  let lastPublicPage = 'index.html?role=learner';
  const publicPages = ['index.html', 'course-detail.html'];

  function localPage(value) {
    if (!value) return null;
    const url = new URL(value, new URL(base, location.href));
    const folder = new URL(base, location.href);
    if (url.origin !== folder.origin || !url.pathname.startsWith(folder.pathname)) return null;
    const file = url.pathname.slice(folder.pathname.length);
    if (!/^[\w-]+\.html$/.test(file) || file === 'sign-in.html') return null;
    url.searchParams.set('ui', 'glass-1');
    return file + url.search + url.hash;
  }
  function showSignIn(next) {
    pendingPage = next || null;
    signInRole.value = currentRole;
    $('#signinForm').hidden = false;
    $('#verifyForm').hidden = true;
    $('#signinStatus').textContent = next ? 'Sign in to continue to this part of the prototype.' : '';
    root.classList.add('is-signed-out');
    $('#signinEmail').focus();
  }
  function showCatalogue() {
    pendingPage = null;
    root.classList.remove('is-signed-out');
    if (!signedIn) frame.src = base + localPage(lastPublicPage);
    $('#pageTitle').focus();
  }

  function saveSignedIn(value) {
    const raw = sessionStorage.getItem(stateKey);
    const state = raw ? JSON.parse(raw) : {};
    state.signedIn = value;
    sessionStorage.setItem(stateKey, JSON.stringify(state));
  }
  function reportStorageError() {
    $('#signinStatus').textContent = 'Browser storage is unavailable. Enable storage and try again; the demo cannot keep your session.';
    $('#verifyStatus').textContent = 'Browser storage is unavailable. Enable storage and try again.';
  }
  function updateNav() {
    $('#roleLabel').textContent = roles[currentRole].label;
    const currentPage = frame.contentWindow && frame.contentWindow.location.pathname.split('/').pop();
    const nav = $('#mainNav');
    const navKey = (signedIn ? 'signed-in-' : 'guest-') + currentRole;
    if (nav.dataset.role !== navKey) {
      const items = signedIn ? roles[currentRole].nav : [['index.html', '⌕', 'Courses']];
      nav.innerHTML = items.map(([file, symbol, label]) =>
        '<a class="nav-item" href="' + base + file + '?role=' + (signedIn ? currentRole : 'learner') +
        '&ui=glass-1' +
        '" target="na-workspace" aria-label="' + label + '" data-explain="Open ' + label + ' for the selected North America persona.">' +
        '<span class="nav-icon" aria-hidden="true">' + symbol + '</span><span>' + label + '</span></a>').join('');
      nav.dataset.role = navKey;
    }
    nav.querySelectorAll('a').forEach(link => {
      link.classList.toggle('active', new URL(link.href).pathname.split('/').pop() === currentPage);
    });
  }
  function openRole(role, destination) {
    if (!roles[role]) role = 'learner';
    currentRole = role;
    persona.value = role;
    signInRole.value = role;
    if (signedIn) {
      frame.src = base + localPage(destination || roles[role].home + '?role=' + role);
      $('#pageTitle').textContent = roles[role].nav[0][2];
    } else if (!frame.getAttribute('src')) {
      frame.src = base + localPage(lastPublicPage);
      $('#pageTitle').textContent = 'Courses';
    }
    $('#signInButton').hidden = signedIn;
    $('#signOutButton').hidden = !signedIn;
    updateNav();
    $('#sidebar').classList.remove('open');
    $('#mobileMenu').setAttribute('aria-expanded', 'false');
    try { sessionStorage.setItem(roleKey, role); if (localStorage.getItem(signedInKey) === 'true') localStorage.setItem(roleKey, role); }
    catch (error) { console.error('Unable to persist the prototype role.', error); }
  }
  function enter(role) {
    try {
      saveSignedIn(true);
      sessionStorage.setItem(signedInKey, 'true');
      if ($('#signinRemember').checked) localStorage.setItem(signedInKey, 'true');
      else localStorage.removeItem(signedInKey);
      signedIn = true;
      let destination = pendingPage;
      if (destination) {
        const target = new URL(destination, new URL(base, location.href));
        const file = target.pathname.split('/').pop();
        if (file === 'checkout.html' && ['learner', 'purchaser'].includes(role)) target.searchParams.set('role', role);
        if (file === 'stakeholder-walkthrough.html') target.searchParams.set('role', role);
        destination = localPage(target.href);
      }
      pendingPage = null;
      root.classList.remove('is-signed-out');
      openRole(role, destination);
      $('#pageTitle').focus();
    } catch (error) {
      console.error('Unable to start the prototype session.', error);
      reportStorageError();
    }
  }
  $('#signinForm').addEventListener('submit', event => {
    event.preventDefault();
    $('#signinStatus').textContent = '';
    $('#signinForm').hidden = true;
    $('#verifyForm').hidden = false;
    $('#verifyCode').focus();
  });
  $('#verifyForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!/^\d{6}$/.test($('#verifyCode').value) || $('#verifyCode').value === '000000') {
      $('#verifyStatus').textContent = 'Enter any six digits except 000000 for this demonstration.';
      $('#verifyCode').focus();
      return;
    }
    $('#verifyStatus').textContent = '';
    enter(signInRole.value);
  });
  $('#signinShowPassword').addEventListener('click', event => {
    const input = $('#signinPassword');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    event.currentTarget.textContent = show ? 'Hide' : 'Show';
    event.currentTarget.setAttribute('aria-pressed', String(show));
  });
  $('#backToSignIn').addEventListener('click', () => {
    $('#verifyForm').hidden = true; $('#signinForm').hidden = false; $('#signinEmail').focus();
  });
  $('#forgotPassword').addEventListener('click', () => { $('#signinStatus').textContent = 'Prototype: password recovery is not connected.'; });
  $('#registerAccount').addEventListener('click', () => { $('#signinStatus').textContent = 'Prototype: registration and identity verification are to be confirmed.'; });
  $('#signinSso').addEventListener('click', () => enter(signInRole.value));
  $('#signInButton').addEventListener('click', () => showSignIn(null));
  $('#browseCatalogue').addEventListener('click', showCatalogue);
  $('#signOutButton').addEventListener('click', () => {
    try {
      saveSignedIn(false);
      sessionStorage.removeItem(signedInKey);
      localStorage.removeItem(signedInKey);
      signedIn = false;
      pendingPage = null;
      lastPublicPage = 'index.html?role=learner';
      frame.src = base + localPage(lastPublicPage);
      root.classList.remove('is-signed-out');
      $('#verifyForm').hidden = true; $('#signinForm').hidden = false;
      $('#signinPassword').value = ''; $('#verifyCode').value = '';
      openRole(currentRole);
      $('#pageTitle').focus();
    } catch (error) { console.error('Unable to sign out of the prototype.', error); window.alert('Unable to clear the prototype session. Check browser storage and try again.'); }
  });
  persona.addEventListener('change', () => openRole(persona.value));
  $('#homeLink').addEventListener('click', event => { event.preventDefault(); openRole(currentRole); });
  $('#mobileMenu').addEventListener('click', () => {
    const open = $('#sidebar').classList.toggle('open');
    $('#mobileMenu').setAttribute('aria-expanded', String(open));
  });
  $('#resetDemo').addEventListener('click', () => {
    try { sessionStorage.removeItem(stateKey); saveSignedIn(signedIn); frame.contentWindow.location.reload(); }
    catch (error) { console.error('Unable to reset demo data.', error); window.alert('Unable to reset demo data. Check browser storage and try again.'); }
  });
  $('#mainNav').addEventListener('click', event => {
    if (event.target.closest('a')) {
      $('#sidebar').classList.remove('open');
      $('#mobileMenu').setAttribute('aria-expanded', 'false');
    }
  });
  frame.addEventListener('load', () => {
    if (!frame.getAttribute('src')) return;
    const frameUrl = new URL(frame.contentWindow.location.href);
    const file = frameUrl.pathname.split('/').pop();
    if (!signedIn) {
      if (!publicPages.includes(file)) {
        const next = file === 'sign-in.html' ? localPage(frameUrl.searchParams.get('next')) : localPage(frameUrl.href);
        showSignIn(next);
        return;
      }
      lastPublicPage = localPage(frameUrl.href) || 'index.html?role=learner';
    }
    const frameRole = frame.contentDocument && frame.contentDocument.body.dataset.role;
    const staffBrowsing = publicPages.includes(file) && ['admin', 'trainer'].includes(currentRole);
    if (signedIn && !staffBrowsing && roles[frameRole] && frameRole !== currentRole) {
      currentRole = frameRole;
      persona.value = frameRole;
      signInRole.value = frameRole;
      try { sessionStorage.setItem(roleKey, frameRole); if (localStorage.getItem(signedInKey) === 'true') localStorage.setItem(roleKey, frameRole); }
      catch (error) { console.error('Unable to persist the prototype role.', error); }
    }
    const title = frame.contentDocument && frame.contentDocument.querySelector('main h1');
    $('#pageTitle').textContent = title ? title.textContent.trim() : 'Training workspace';
    updateNav();
  });
  try {
    signedIn = sessionStorage.getItem(signedInKey) === 'true' || localStorage.getItem(signedInKey) === 'true';
    if (signedIn) {
      saveSignedIn(true);
    } else saveSignedIn(false);
    openRole(sessionStorage.getItem(roleKey) || (signedIn && localStorage.getItem(roleKey)) || 'learner');
  } catch (error) { console.error('Unable to restore the prototype session.', error); reportStorageError(); }
})();
