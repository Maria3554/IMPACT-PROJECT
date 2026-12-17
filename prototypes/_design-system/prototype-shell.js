/* Prototype review toolbar: switch brand (PHINIA / Delphi), persona and screen state live.
   This toolbar is review chrome only – it is not part of the designed UI. */
(function () {
  // Pages opt into a region with <body data-region="na">. Default region is EMEA.
  // EMEA scope: Admin and B2C only. NA scope: the four NA personas (see docs/domain/training-portal.md §9).
  const REGION = document.body.dataset.region === 'na' ? 'na' : 'emea';
  const ROLE_SETS = {
    emea: {
      admin: 'Admin (PHINIA internal)',
      b2c: 'B2C Customer Learner'
    },
    na: {
      admin: 'Training Administrator',
      trainer: 'Trainer',
      purchaser: 'Purchaser',
      learner: 'Learner'
    }
  };
  const ROLES = ROLE_SETS[REGION];
  // Start screen of each persona, relative to the hub (prototypes/index.html)
  const PERSONA_HOMES = {
    emea: { admin: 'prototypes/admin/dashboard.html', b2c: 'prototypes/b2c/catalogue.html' },
    na: { admin: 'na-portal/admin-dashboard.html', trainer: 'na-portal/trainer-dashboard.html',
          purchaser: 'na-portal/index.html', learner: 'na-portal/my-training.html' }
  };
  const PERSONA_HOME = PERSONA_HOMES[REGION];
  const STATE_LABELS = { default: 'Default', loading: 'Loading', empty: 'Empty', error: 'Error', success: 'Success' };
  const ROOT = new URL('../', document.currentScript ? document.currentScript.src : location.href);
  const BRANDS = { phinia: 'PHINIA', delphi: 'Delphi' };
  // Official logo files in prototypes/_assets/logos/ (see README there). Never recreate a logo.
  const LOGOS = { phinia: { header: 'PHINIA Logo.png', footer: 'PHINIA Logo.png', alt: 'PHINIA' },
                  delphi: { header: '../logo/delphi-logo-blue.png', footer: 'Delphi Logo.png', alt: 'Delphi' } };

  const html = document.documentElement;
  const body = document.body;
  const tokenLink = document.getElementById('brand-tokens');
  const params = new URLSearchParams(location.search);

  function setBrand(brand) {
    html.dataset.brand = brand;
    // Brand-locked pages must not overwrite the reviewer's brand choice for other prototypes.
    if (!body.dataset.brandLock) { try { sessionStorage.setItem('proto-brand', brand); } catch (e) { /* storage unavailable */ } }
    if (tokenLink) tokenLink.href = tokenLink.href.replace(/tokens-(phinia|delphi)\.css/, 'tokens-' + brand + '.css');
    document.querySelectorAll('[data-logo]').forEach(function (slot) {
      const cfg = LOGOS[brand];
      const src = slot.dataset.logoBase + cfg[slot.dataset.logo === 'footer' ? 'footer' : 'header'].split('/').map(encodeURIComponent).join('/');
      const img = new Image();
      img.onload = function () { slot.innerHTML = ''; img.className = 'logo'; img.alt = cfg.alt; slot.appendChild(img); };
      img.onerror = function () { slot.innerHTML = '<span class="logo-placeholder">' + cfg.alt + ' logo – official file required</span>'; };
      img.src = src;
    });
    document.querySelectorAll('[data-brand-text-phinia]').forEach(function (el) {
      const t = el.dataset['brandText' + (brand === 'phinia' ? 'Phinia' : 'Delphi')];
      if (t) el.textContent = t;
    });
    document.dispatchEvent(new CustomEvent('proto:brand', { detail: brand }));
  }
  function setState(state) {
    body.dataset.state = state;
    document.dispatchEvent(new CustomEvent('proto:state', { detail: state }));
  }
  function setRole(role) {
    const changed = body.dataset.role !== role;
    body.dataset.role = role;
    document.querySelectorAll('[data-role-label]').forEach(function (el) { el.textContent = ROLES[role]; });
    if (changed) document.dispatchEvent(new CustomEvent('proto:role', { detail: role }));
  }
  function keepParamsOnLinks() {
    document.querySelectorAll('a[href$=".html"], a[href*=".html?"], a[href*=".html#"]').forEach(function (a) {
      const url = new URL(a.getAttribute('href'), location.href);
      url.searchParams.set('brand', html.dataset.brand);
      url.searchParams.set('role', a.dataset.asRole || body.dataset.role);
      url.searchParams.set('ui', 'glass-2');
      url.searchParams.delete('state');
      a.href = url.toString();
    });
  }

  // Pages list the states they design in <body data-states="default empty error">
  const states = (body.dataset.states || '').split(/\s+/).filter(Boolean);
  const isHub = body.hasAttribute('data-hub');

  // A page can lock its brand (<body data-brand-lock="phinia">); the brand switcher is then hidden.
  const lockedBrand = body.dataset.brandLock;
  // A page can serve several personas (<body data-roles="learner purchaser">); the ?role= parameter picks one of them.
  const pageRoles = (body.dataset.roles || '').split(/\s+/).filter(Boolean);
  let storedBrand = null;
  try { storedBrand = sessionStorage.getItem('proto-brand'); } catch (e) { /* storage unavailable */ }
  setBrand(lockedBrand || params.get('brand') || storedBrand || html.dataset.brand || 'phinia');
  if (isHub) setRole(body.dataset.role || 'b2c');
  else if (pageRoles.indexOf(params.get('role')) > -1) setRole(params.get('role'));
  else setRole(body.dataset.role || params.get('role') || 'b2c');
  if (states.length) setState(states.indexOf(params.get('state')) > -1 ? params.get('state') : states[0]);

  const bar = document.createElement('div');
  bar.className = 'proto-toolbar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Prototype review controls');
  bar.innerHTML = '<span>Prototype' + (REGION === 'na' ? ' · NA' : '') + '</span>' +
    (lockedBrand ? '' : '<label>Brand <select id="proto-brand">' + Object.keys(BRANDS).map(k => '<option value="' + k + '">' + BRANDS[k] + '</option>').join('') + '</select></label>') +
    (isHub ? '' : '<label>Persona <select id="proto-role">' + Object.keys(ROLES).map(k => '<option value="' + k + '">' + ROLES[k] + '</option>').join('') + '</select></label>') +
    (states.length ? '<label>State <select id="proto-state">' + states.map(k => '<option value="' + k + '">' + (STATE_LABELS[k] || k) + '</option>').join('') + '</select></label>' : '') +
    (isHub ? '' : '<a href="' + new URL('index.html', ROOT).href + '" data-as-role="' + body.dataset.role + '">All prototypes</a>');
  body.appendChild(bar);
  const b = bar.querySelector('#proto-brand'), r = bar.querySelector('#proto-role'), s = bar.querySelector('#proto-state');
  if (b) {
    b.value = html.dataset.brand;
    b.addEventListener('change', function () { setBrand(b.value); keepParamsOnLinks(); });
  }
  if (r) {
    r.value = body.dataset.role;
    // If this page serves the chosen persona, switch in place; otherwise open that persona's start screen.
    r.addEventListener('change', function () {
      if (pageRoles.indexOf(r.value) > -1) {
        setRole(r.value);
        const here = new URL(location.href);
        here.searchParams.set('role', r.value);
        history.replaceState(null, '', here.href);
        keepParamsOnLinks();
        return;
      }
      const url = new URL(PERSONA_HOME[r.value], ROOT);
      url.searchParams.set('brand', html.dataset.brand);
      url.searchParams.set('role', r.value);
      url.searchParams.set('ui', 'glass-2');
      location.href = url.href;
    });
  }
  if (s) { s.value = body.dataset.state; s.addEventListener('change', function () { setState(s.value); }); }
  keepParamsOnLinks();

  window.PrototypeShell = {
    setBrand: function (brand) { if (lockedBrand) return; setBrand(brand); if (b) b.value = brand; keepParamsOnLinks(); },
    setState: function (state) { setState(state); if (s) s.value = state; },
    refreshLinks: keepParamsOnLinks,
    // Call after a page script injects header/footer or links, to apply logos, brand text and link params.
    refresh: function () { setBrand(html.dataset.brand); setRole(body.dataset.role); keepParamsOnLinks(); }
  };
})();
