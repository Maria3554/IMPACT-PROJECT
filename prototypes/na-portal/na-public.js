/* NA prototype – public, Learner and Purchaser screens. Depends on na-core.js (window.NA). */
(function () {
  'use strict';
  const N = window.NA;
  const { $, $$, esc, icon, money, COURSES, TRAINERS, PEOPLE, store, params } = N;
  const body = document.body;

  const publicClasses = () => N.classes()
    .filter(c => !c.private && ['Draft', 'Completed', 'Cancelled'].indexOf(c.status) === -1 && N.daysFromToday(c.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const me = () => body.dataset.role === 'purchaser' ? PEOPLE.purchaser : PEOPLE.learner;
  const goCheckout = (course, classId) => 'checkout.html?course=' + course + (classId ? '&class=' + classId : '');
  const bookHref = (course, classId) => store.get().signedIn ? goCheckout(course, classId)
    : 'sign-in.html?next=' + encodeURIComponent(goCheckout(course, classId));
  const reminderDates = c => [['2 weeks before', N.addDays(c.date, -14)], ['1 week before', N.addDays(c.date, -7)], ['24 hours before', N.addDays(c.date, -1)]];
  function reminderList(c) {
    return '<ul class="meta">' + reminderDates(c).map(r => {
      const past = N.daysFromToday(r[1]) < 0;
      return '<li>' + icon(past ? 'check' : 'bell') + '<span>' + r[0] + ' – ' + N.fmtShort(r[1]) + (past ? ' (sent)' : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  function joiningBlock(c, showLink) {
    if (c.type === 'Virtual') return '<p>' + icon('monitor') + ' <strong>Live online.</strong> ' +
      (showLink ? 'Joining link: <a href="#" data-join>' + esc(c.link) + '</a> <span data-sample>(sample)</span>' : 'Your joining link is in your booking email and in My Training.') + '</p>';
    return '<p>' + icon('pin') + ' <strong>' + esc(c.venue) + '</strong><br><a href="#" data-map>Open in maps</a></p>';
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-join]')) { e.preventDefault(); N.toast('Prototype: the virtual class would open in the meeting tool.'); }
    if (e.target.closest('[data-map]')) { e.preventDefault(); N.toast('Prototype: the address would open in your maps app.'); }
    if (e.target.closest('[data-absorb]')) { e.preventDefault(); N.toast('Prototype: Absorb LMS would open in a new tab, signed in with your Garage 360 Training account.'); }
  });

  // ---------- Catalogue (index.html) ----------
  function initCatalogue() {
    const form = $('#filter-form'), results = $('#results'), count = $('#result-count'), chips = $('#active-filters');
    const cities = Array.from(new Set(publicClasses().filter(c => c.type === 'In-person').map(c => c.city))).sort();
    $('#f-location').insertAdjacentHTML('beforeend', cities.map(c => '<option>' + esc(c) + '</option>').join(''));
    const published = store.get().published.map(c => c.id);
    function values() {
      return { q: $('#f-q').value.trim().toLowerCase(), types: $$('[name="f-type"]:checked').map(i => i.value), location: $('#f-location').value,
        month: $('#f-month').value, available: $('#f-available').checked, sort: $('#f-sort').value };
    }
    function render() {
      const v = values();
      const items = [];
      Object.keys(COURSES).forEach(code => {
        const c = COURSES[code];
        if (v.q && (c.title + ' ' + c.code + ' ' + c.summary).toLowerCase().indexOf(v.q) === -1) return;
        if (c.format === 'self') {
          if (v.types.length && v.types.indexOf('Self-paced') === -1) return;
          if (v.location) return;
          items.push({ code, c, classes: [], sortDate: '9999', price: c.price });
          return;
        }
        let list = publicClasses().filter(k => k.course === code);
        if (v.types.length) list = list.filter(k => v.types.indexOf(k.type) > -1);
        if (v.location) list = list.filter(k => k.city === v.location);
        if (v.month) list = list.filter(k => k.date.slice(0, 7) === v.month);
        if (v.available) list = list.filter(k => k.left > 0);
        if (!list.length) return;
        items.push({ code, c, classes: list, sortDate: list[0].date, price: c.price });
      });
      items.sort((a, b) => v.sort === 'price' ? a.price - b.price : v.sort === 'name' ? a.c.title.localeCompare(b.c.title) : a.sortDate.localeCompare(b.sortDate));
      const nClasses = items.reduce((n, i) => n + i.classes.length, 0);
      count.textContent = items.length ? "We've found " + items.length + (items.length === 1 ? ' course' : ' courses') + ' and ' + nClasses + ' upcoming ' + (nClasses === 1 ? 'class' : 'classes') + ' for you' : '';
      const active = [];
      if (v.q) active.push(['q', 'Search: ' + v.q]);
      v.types.forEach(t => active.push(['type:' + t, t]));
      if (v.location) active.push(['location', v.location]);
      if (v.month) active.push(['month', $('#f-month').selectedOptions[0].textContent]);
      if (v.available) active.push(['available', 'Hide full classes']);
      chips.innerHTML = active.length ? active.map(a => '<button type="button" class="filter-chip" data-clear="' + esc(a[0]) + '" aria-label="Remove filter ' + esc(a[1]) + '">' + esc(a[1]) + icon('x') + '</button>').join('') +
        '<button type="button" class="link-btn" data-clear="all">Clear all</button>' : '';
      if (!items.length) {
        results.innerHTML = '<div class="empty-state">' + icon('search') + '<h3>No courses match your filters</h3><p>Try another course type, location or month, or clear the filters to see all upcoming classes.</p>' +
          '<button type="button" class="btn btn--secondary" data-clear="all">Clear filters</button></div>';
        return;
      }
      results.innerHTML = '<ul class="grid grid--3 plain-list">' + items.map(i => {
        const c = i.c;
        let meta, chipsHtml, cta;
        if (c.format === 'self') {
          chipsHtml = N.chip('neutral', 'play', 'Self-paced');
          meta = '<li>' + icon('clock') + '<span>' + esc(c.duration) + '</span></li><li>' + icon('play') + '<span>Start any time in Absorb LMS</span></li>' +
            '<li>' + icon('key') + '<span>1 year of access per activation key</span></li>';
          cta = '<a class="btn btn--primary btn--block" href="course-detail.html?course=' + i.code + '">Buy access</a>';
        } else {
          const next = i.classes[0];
          const types = Array.from(new Set(i.classes.map(k => k.type)));
          chipsHtml = types.map(t => N.chip('neutral', N.typeIcon(t), t)).join('') + N.availChip(next) +
            (i.classes.some(k => published.indexOf(k.id) > -1) ? N.chip('highlight', 'bell', 'Just published') : '');
          meta = '<li>' + icon('calendar') + '<span><strong>Next class:</strong> ' + esc(N.when(next)) + '</span></li>' +
            '<li>' + icon(N.typeIcon(next.type)) + '<span>' + esc(N.where(next)) + '</span></li>' +
            '<li>' + icon('users') + '<span>' + esc(N.seatsText(next)) + '</span></li>' +
            '<li>' + icon('clock') + '<span>' + esc(c.duration) + (i.classes.length > 1 ? ' · ' + i.classes.length + ' upcoming classes' : '') + '</span></li>';
          cta = '<a class="btn btn--primary btn--block" href="course-detail.html?course=' + i.code + '">View classes</a>';
        }
        return '<li class="card">' + N.courseMedia(c, 'card__media') +
          '<div class="card__body"><div class="chip-row">' + chipsHtml + '</div><h3>' + esc(c.title) + '</h3><ul class="meta">' + meta + '</ul>' +
          '<p class="price" data-sample>' + money(c.price) + '<span class="price__label">per place · sample price</span></p></div>' +
          '<div class="card__footer">' + cta + '</div></li>';
      }).join('') + '</ul>';
      N.refreshLinks();
    }
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    form.addEventListener('submit', e => e.preventDefault());
    $('#f-sort').addEventListener('change', render);
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-clear]'); if (!b) return;
      const k = b.dataset.clear;
      if (k === 'all' || k === 'q') $('#f-q').value = '';
      if (k === 'all' || k === 'location') $('#f-location').value = '';
      if (k === 'all' || k === 'month') $('#f-month').value = '';
      if (k === 'all' || k === 'available') $('#f-available').checked = false;
      $$('[name="f-type"]').forEach(i => { if (k === 'all' || k === 'type:' + i.value) i.checked = false; });
      render();
    });
    const sr = $('#show-results'); if (sr) sr.addEventListener('click', () => { $('#filters').open = false; $('#results-h').focus(); });
    if (params.get('type')) $$('[name="f-type"]').forEach(i => { i.checked = i.value === params.get('type'); });
    render();
  }

  // ---------- Course detail ----------
  function initCourseDetail() {
    const code = COURSES[params.get('course')] ? params.get('course') : 'DCR';
    const c = COURSES[code];
    document.title = c.title + ' – Garage 360 Training North America (prototype)';
    $('#crumb-course').textContent = c.title;
    $('#course-title').textContent = c.title;
    $('#course-summary').textContent = c.summary;
    $('#course-img').outerHTML = N.courseMedia(c, 'media-device').replace(/^<(\w+)/, '<$1 id="course-img"');
    $('#learn').innerHTML = c.learn.map(l => '<li>' + esc(l) + '</li>').join('');
    $('#who').textContent = c.who; $('#prereq').textContent = c.prereq;
    const facts = $('#facts');
    if (c.format === 'self') {
      facts.innerHTML = '<li>' + icon('play') + '<span>Self-paced in Absorb LMS</span></li><li>' + icon('clock') + '<span>' + esc(c.duration) + '</span></li>' +
        '<li>' + icon('key') + '<span>1 year of access from activation</span></li><li>' + icon('tag') + '<span>Course code ' + esc(c.code) + '</span></li>';
      $('#classes-section').hidden = true; $('#instructor-info').hidden = true; $('#self-info').hidden = false;
      $('#side').innerHTML = '<p class="price" data-sample>' + money(c.price) + '<span class="price__label">per place · sample price</span></p>' +
        '<ul class="meta"><li>' + icon('key') + '<span>One activation key per place</span></li><li>' + icon('calendar') + '<span>Each key gives 1 year of access from activation</span></li>' +
        '<li>' + icon('users') + '<span>Buy for yourself or for your whole team</span></li></ul>' +
        '<a class="btn btn--primary btn--block" href="' + bookHref(code) + '">Buy access</a>' +
        '<p class="hint" data-visible-to="learner">Already have an activation key? <a href="redeem-key.html">Redeem your key</a></p>';
      $('#mobile-cta').innerHTML = '<span class="price" data-sample>' + money(c.price) + '</span><a class="btn btn--primary" href="' + bookHref(code) + '">Buy access</a>';
      N.refreshLinks();
      return;
    }
    const list = publicClasses().filter(k => k.course === code);
    const types = Array.from(new Set(list.map(k => k.type)));
    facts.innerHTML = '<li>' + icon('clock') + '<span>' + esc(c.duration) + '</span></li>' +
      '<li>' + icon('users') + '<span>Instructor-led: ' + esc(types.join(' and ') || 'In-person or virtual') + '</span></li>' +
      '<li>' + icon('globe') + '<span>English</span></li><li>' + icon('tag') + '<span>Course code ' + esc(c.code) + '</span></li>';
    const pre = params.get('class');
    const firstOpen = (list.find(k => k.id === pre && k.left > 0) || list.find(k => k.left > 0) || {}).id;
    const opts = $('#class-options');
    if (!list.length) {
      opts.innerHTML = '<div class="empty-state">' + icon('calendar') + '<h3>No upcoming classes right now</h3><p>New classes are published regularly. Your shop can also request this course on-site.</p>' +
        '<a class="btn btn--secondary" href="onsite-request.html?course=' + code + '" data-as-role="purchaser">Request on-site training</a></div>';
    } else {
      opts.innerHTML = '<legend class="sr-only">Choose a class</legend>' + list.map(k => {
        const full = k.left <= 0;
        return '<label class="option"><input type="radio" name="class" value="' + k.id + '"' + (k.id === firstOpen ? ' checked' : '') + (full ? ' disabled' : '') + '>' +
          '<span><strong>' + esc(N.when(k)) + '</strong><br>' + icon(N.typeIcon(k.type)) + ' ' + esc(k.type) + ' · ' + esc(N.where(k)) +
          '<br><span class="hint">Trainer: ' + esc(k.trainer ? TRAINERS[k.trainer].name : 'To be announced') + '</span></span>' +
          '<span class="option__aside">' + N.availChip(k) + '<span>' + esc(N.seatsText(k)) + '</span>' + (full ? '<span class="hint">Full – choose another class</span>' : '') + '</span></label>';
      }).join('');
    }
    function side() {
      const sel = $('input[name="class"]:checked');
      const k = sel ? N.cls(sel.value) : null;
      $('#side').innerHTML = '<p class="price" data-sample>' + money(c.price) + '<span class="price__label">per place · sample price</span></p>' +
        (k ? '<ul class="meta"><li>' + icon('calendar') + '<span>' + esc(N.when(k)) + '</span></li><li>' + icon(N.typeIcon(k.type)) + '<span>' + esc(k.type + ' · ' + N.where(k)) + '</span></li>' +
          '<li>' + icon('users') + '<span>' + esc(N.seatsText(k)) + '</span></li></ul>' +
          '<a class="btn btn--primary btn--block" href="' + bookHref(code, k.id) + '">Book this class</a>' +
          '<p class="hint" data-visible-to="purchaser">Booking for several people? Choose the number of places at checkout.</p>'
          : '<p>All upcoming classes are full.</p><a class="btn btn--secondary btn--block" href="onsite-request.html?course=' + code + '" data-as-role="purchaser">Request on-site training</a>');
      $('#mobile-cta').innerHTML = k ? '<span class="price" data-sample>' + money(c.price) + '</span><a class="btn btn--primary" href="' + bookHref(code, k.id) + '">Book this class</a>' : '';
      N.refreshLinks();
    }
    opts.addEventListener('change', side);
    side();
  }

  // ---------- Sign in + identity verification ----------
  function initSignIn() {
    const next = params.get('next') || 'index.html';
    const tabs = $$('[role="tab"]');
    tabs.forEach(t => t.addEventListener('click', () => {
      tabs.forEach(x => { x.setAttribute('aria-selected', String(x === t)); $('#' + x.getAttribute('aria-controls')).hidden = x !== t; });
    }));
    $('#si-email').value = me().email;
    document.addEventListener('proto:role', () => { $('#si-email').value = me().email; });
    function toVerify(email) {
      $('#step-account').hidden = true; $('#step-verify').hidden = false;
      $('#verify-email').textContent = email.replace(/^(.).*(@.*)$/, '$1•••$2');
      $('#stepper-verify').setAttribute('aria-current', 'step'); $('#stepper-account').removeAttribute('aria-current');
      $('#v-code').focus();
    }
    $('#signin-form').addEventListener('submit', e => {
      e.preventDefault();
      const ok1 = N.fieldError($('#si-email'), /.+@.+\..+/.test($('#si-email').value) ? '' : 'Enter your email address, for example name@shop.com.');
      const ok2 = N.fieldError($('#si-password'), $('#si-password').value.length >= 8 ? '' : 'Enter your password (at least 8 characters).');
      if (ok1 && ok2) toVerify($('#si-email').value);
    });
    $('#create-form').addEventListener('submit', e => {
      e.preventDefault();
      const checks = [
        N.fieldError($('#ca-name'), $('#ca-name').value.trim() ? '' : 'Enter your full name.'),
        N.fieldError($('#ca-email'), /.+@.+\..+/.test($('#ca-email').value) ? '' : 'Enter an email address, for example name@shop.com.'),
        N.fieldError($('#ca-password'), $('#ca-password').value.length >= 8 ? '' : 'Use at least 8 characters.'),
        N.fieldError($('#ca-terms'), $('#ca-terms').checked ? '' : 'Accept the terms to create your account.')
      ];
      const sum = $('#create-errors');
      if (checks.indexOf(false) > -1) {
        sum.hidden = false;
        sum.innerHTML = icon('alert') + '<div><p><strong>Please fix ' + checks.filter(x => !x).length + ' field(s):</strong></p><ul>' +
          $$('#create-form [aria-invalid="true"]').map(i => '<li><a href="#' + i.id + '">' + esc($('label[for="' + i.id + '"]').textContent.trim()) + '</a></li>').join('') + '</ul></div>';
        sum.focus();
        return;
      }
      sum.hidden = true; toVerify($('#ca-email').value);
    });
    $('#verify-form').addEventListener('submit', e => {
      e.preventDefault();
      const v = $('#v-code').value.trim();
      if (!/^\d{6}$/.test(v)) { N.fieldError($('#v-code'), 'Enter the 6-digit code from the email.'); return; }
      if (v === '000000') { N.fieldError($('#v-code'), 'That code is not correct or has expired. Check the latest email or send a new code.'); return; }
      N.fieldError($('#v-code'), '');
      store.update(s => { s.signedIn = true; });
      $('#step-verify').hidden = true; $('#step-done').hidden = false;
      const go = $('#continue-link'); go.href = next; go.textContent = /checkout/.test(next) ? 'Continue to checkout' : 'Continue'; N.refreshLinks(); go.focus();
    });
    $('#resend').addEventListener('click', () => N.toast('A new code was sent (prototype). Any 6 digits except 000000 will work.'));
  }

  // ---------- Checkout ----------
  function initCheckout() {
    const code = COURSES[params.get('course')] ? params.get('course') : 'DCR';
    const c = COURSES[code];
    const self = c.format === 'self';
    const k = self ? null : (N.cls(params.get('class')) || publicClasses().find(x => x.course === code && x.left > 0));
    if (!self && !k) { $('#checkout-main').innerHTML = '<div class="alert" role="alert">' + icon('alert') + '<div><p><strong>This class is no longer available.</strong></p><p><a href="course-detail.html?course=' + code + '">Choose another class</a></p></div></div>'; return; }
    const maxQty = self ? 100 : k.left;
    let step = 1;
    $('#co-title').textContent = c.title;
    $('#qty').max = maxQty;
    $('#qty-hint').textContent = self ? 'Up to 100 places per order. You get one activation key per place.' : maxQty + ' seats left in this class.';
    $$('[data-self]').forEach(el => { el.hidden = !self; });
    $$('[data-class-only]').forEach(el => { el.hidden = self; });
    if (params.get('qty')) { $('#for-others').checked = true; $('#qty').value = Math.min(maxQty, parseInt(params.get('qty'), 10) || 1); }
    else $('#qty').value = Math.min(self ? 20 : 2, maxQty);
    function forOthers() { return $('#for-others').checked; }
    function qty() { return forOthers() ? Math.max(1, Math.min(maxQty, parseInt($('#qty').value, 10) || 1)) : 1; }
    function includeMe() { return !forOthers() || $('#include-me').checked; }
    function summary() {
      const q = qty(), total = q * c.price;
      $('#summary').innerHTML = '<h2 class="h3">Order summary</h2><p><strong>' + esc(c.title) + '</strong></p>' +
        (self ? '<ul class="meta"><li>' + icon('play') + '<span>Self-paced · Absorb LMS</span></li><li>' + icon('key') + '<span>' + q + ' activation key' + (q > 1 ? 's' : '') + ' · 1 year access each</span></li></ul>'
          : '<ul class="meta"><li>' + icon('calendar') + '<span>' + esc(N.when(k)) + '</span></li><li>' + icon(N.typeIcon(k.type)) + '<span>' + esc(k.type + ' · ' + N.where(k)) + '</span></li></ul>') +
        '<hr class="muted-rule"><dl data-sample><dt>Places</dt><dd>' + q + '</dd><dt>Price per place</dt><dd>' + money(c.price) + '</dd>' +
        '<dt>Sales tax</dt><dd>TBC</dd><dt class="total">Total</dt><dd class="total">' + money(total) + '</dd></dl>' +
        '<p class="hint">Sample prices in USD. Sales tax handling with Stripe is to be confirmed.</p>';
      $('#pay-btn').textContent = 'Pay ' + money(total);
    }
    function learnerRows() {
      const q = qty(), wrap = $('#learner-rows');
      if (self) return;
      const rows = [];
      for (let i = 0; i < q; i++) {
        const isMe = includeMe() && i === 0;
        const person = isMe ? me() : null;
        rows.push('<fieldset class="form-section"><legend>Place ' + (i + 1) + (isMe ? ' – you' : '') + '</legend><div class="form-grid">' +
          '<div class="field"><label for="ln-' + i + '">Full name</label><input class="input" id="ln-' + i + '" autocomplete="' + (isMe ? 'name' : 'off') + '"' + (person ? ' value="' + esc(person.name) + '" readonly' : '') + '></div>' +
          '<div class="field"><label for="le-' + i + '">Email</label><input class="input" type="email" id="le-' + i + '" autocomplete="' + (isMe ? 'email' : 'off') + '"' + (person ? ' value="' + esc(person.email) + '" readonly' : '') + '></div></div></fieldset>');
      }
      wrap.innerHTML = rows.join('');
      wrap.hidden = $('#assign-later').checked && forOthers();
    }
    function sync() {
      $('#others-fields').hidden = !forOthers();
      $('#assign-later-wrap').hidden = self || !forOthers();
      summary();
    }
    function show(n) {
      step = n;
      $$('[data-step]').forEach(s => { s.hidden = Number(s.dataset.step) !== n; });
      $$('.stepper li').forEach((li, i) => { if (i === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      if (n === 2) {
        learnerRows();
        $('#self-learners').innerHTML = forOthers()
          ? '<p>You will receive <strong>' + qty() + ' activation keys</strong> on the confirmation page and by email. Share one key with each learner. Each key activates 1 year of access to <strong>' + esc(c.title) + '</strong> in Absorb LMS.</p>' + (includeMe() ? '<p>One key is for you. You can activate it right after payment.</p>' : '')
          : '<p>You will receive <strong>1 activation key</strong> for yourself. You can activate it right after payment.</p>';
      }
      if (n === 3) {
        const q = qty();
        $('#review').innerHTML = '<ul class="meta"><li>' + icon('users') + '<span>' + (forOthers() ? q + ' place' + (q > 1 ? 's' : '') + (includeMe() ? ' (including you)' : ' for other people') : '1 place for you') + '</span></li>' +
          (self ? '<li>' + icon('key') + '<span>' + q + ' activation key' + (q > 1 ? 's' : '') + ' generated when payment succeeds</span></li>'
            : '<li>' + icon('mail') + '<span>' + ($('#assign-later').checked && forOthers() ? 'Learners assigned later' : 'Booking notification sent to each learner') + '</span></li>') + '</ul>';
      }
      const h = $('[data-step="' + n + '"] h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
    }
    $$('[name="who"]').forEach(r => r.addEventListener('change', sync));
    $('#qty').addEventListener('input', summary);
    $('#include-me').addEventListener('change', summary);
    $('#assign-later').addEventListener('change', () => { $('#learner-rows').hidden = $('#assign-later').checked; });
    $('#to-step-2').addEventListener('click', () => {
      const v = parseInt($('#qty').value, 10);
      if (forOthers() && (!v || v < 1 || v > maxQty)) { N.fieldError($('#qty'), 'Enter a number from 1 to ' + maxQty + '.'); return; }
      N.fieldError($('#qty'), ''); show(2);
    });
    $('#to-step-3').addEventListener('click', () => {
      if (!self && !($('#assign-later').checked && forOthers())) {
        let ok = true;
        $$('#learner-rows input').forEach(i => {
          const bad = i.type === 'email' ? !/.+@.+\..+/.test(i.value) : !i.value.trim();
          if (!N.fieldError(i, bad ? (i.type === 'email' ? 'Enter the learner\'s email address.' : 'Enter the learner\'s full name.') : '')) ok = false;
        });
        if (!ok) { $('#learner-rows [aria-invalid="true"]').focus(); return; }
      }
      show(3);
    });
    $$('[data-back]').forEach(b => b.addEventListener('click', () => show(step - 1)));
    $('#pay-form').addEventListener('submit', e => {
      e.preventDefault();
      const num = $('#card-number').value.replace(/\s/g, '');
      const checks = [
        N.fieldError($('#card-number'), /^\d{12,19}$/.test(num) ? '' : 'Enter the card number (12 to 19 digits).'),
        N.fieldError($('#card-exp'), /^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test($('#card-exp').value) ? '' : 'Enter the expiry date as MM / YY.'),
        N.fieldError($('#card-cvc'), /^\d{3,4}$/.test($('#card-cvc').value) ? '' : 'Enter the 3 or 4 digit security code.'),
        N.fieldError($('#card-zip'), /^\d{5}$/.test($('#card-zip').value) ? '' : 'Enter a 5-digit ZIP code.')
      ];
      if (checks.indexOf(false) > -1) { $('#pay-form [aria-invalid="true"]').focus(); return; }
      if (/0002$/.test(num)) {
        const f = $('#pay-failed'); f.hidden = false; f.focus(); return;
      }
      $('#pay-failed').hidden = true;
      const btn = $('#pay-btn'); btn.disabled = true; btn.textContent = 'Processing payment…';
      const q = qty();
      const id = store.next('ORD-NA-');
      const role = body.dataset.role;
      const order = { id, date: N.TODAY_ISO, buyer: me().name, org: role === 'purchaser' ? PEOPLE.purchaser.org : '', mine: role === 'purchaser', self: role === 'learner',
        course: code, kind: self ? 'self' : 'class', qty: q, unit: c.price, payment: 'Successful', forOthers: forOthers(), includeMe: includeMe() };
      if (self) {
        order.keys = N.generateKeys(code, q);
      } else {
        order.classId = k.id;
        order.learners = Array.from({ length: q }, (_, i) => {
          if ($('#assign-later').checked && forOthers() && !(includeMe() && i === 0)) return null;
          const n = $('#ln-' + i), m = $('#le-' + i);
          return n ? { name: n.value.trim(), email: m.value.trim() } : null;
        });
      }
      store.update(s => { s.orders.push(order); s.signedIn = true; });
      setTimeout(() => { location.href = 'confirmation.html?order=' + id + '&role=' + role; }, 600);
    });
    sync(); show(1);
  }

  // ---------- Confirmation ----------
  function initConfirmation() {
    const all = N.orders();
    const latest = store.get().orders.slice(-1)[0];
    const o = all.find(x => x.id === params.get('order')) || (latest && all.find(x => x.id === latest.id)) || all.find(x => x.id === 'ORD-NA-1102');
    const c = COURSES[o.course];
    const main = $('#confirm');
    if (o.kind === 'self') {
      const ks = N.keys().filter(x => x.order === o.id);
      const mineKey = o.includeMe || !o.forOthers ? ks.find(x => x.status === 'Unused') : null;
      main.innerHTML = '<div class="alert alert--success" role="status" tabindex="-1" id="confirm-alert">' + icon('checkCircle') + '<div><p><strong>Payment successful. ' + ks.length + ' activation key' + (ks.length > 1 ? 's' : '') + ' generated.</strong></p>' +
        '<p>Order ' + esc(o.id) + ' · ' + esc(c.title) + ' · ' + money(o.qty * o.unit) + ' <span data-sample>(sample)</span>. A receipt and the keys were emailed to ' + esc(me().email) + '.</p></div></div>' +
        '<section class="panel stack" aria-labelledby="keys-h"><h2 id="keys-h">Your activation keys</h2>' +
        '<p>Each key gives one learner 1 year of access to <strong>' + esc(c.title) + '</strong> in Absorb LMS, starting when the key is activated. Self-paced courses don\'t have a class date, so there is no calendar invite.</p>' +
        '<div class="table-wrap"><table class="table"><caption>First ' + Math.min(5, ks.length) + ' of ' + ks.length + ' keys</caption><thead><tr><th scope="col">Activation key</th><th scope="col">Status</th></tr></thead><tbody>' +
        ks.slice(0, 5).map(x => '<tr><td><span class="key-code">' + esc(x.key) + '</span></td><td>' + N.statusChip(N.purchaserKeyStatus(x)) + '</td></tr>').join('') + '</tbody></table></div>' +
        '<div class="row">' + (mineKey ? '<a class="btn btn--primary" href="redeem-key.html?key=' + mineKey.key + '" data-as-role="learner">Activate my key now</a>' : '') +
        (o.mine ? '<a class="btn btn--' + (mineKey ? 'outline' : 'primary') + '" href="order-detail.html?order=' + o.id + '" data-as-role="purchaser">View all ' + ks.length + ' keys in your order</a>' : '') + '</div></section>' +
        '<section class="panel panel--alt stack" aria-labelledby="next-h"><h2 id="next-h" class="h3">What happens next</h2><ol>' +
        '<li>Share one key with each learner, for example by copying them from your order.</li><li>Each learner goes to <strong>Redeem a key</strong>, enters the key and opens the course in Absorb LMS.</li>' +
        '<li>Your order shows each key as Used or Unused. Learner progress is not shown to purchasers.</li></ol>' +
        '<p class="tbc-note">Whether purchasers can resend or reassign unused keys.</p></section>';
    } else {
      const k = N.cls(o.classId);
      const bks = N.bookings().filter(b => b.order === o.id);
      main.innerHTML = '<div class="alert alert--success" role="status" tabindex="-1" id="confirm-alert">' + icon('checkCircle') + '<div><p><strong>You\'re booked. Payment successful.</strong></p>' +
        '<p>Order ' + esc(o.id) + ' · ' + o.qty + ' place' + (o.qty > 1 ? 's' : '') + ' · ' + money(o.qty * o.unit) + ' <span data-sample>(sample)</span>. A confirmation email was sent to ' + esc(me().email) + '.</p></div></div>' +
        '<section class="panel stack" aria-labelledby="class-h"><h2 id="class-h">' + esc(c.title) + '</h2>' +
        '<div class="chip-row">' + N.statusChip('Confirmed') + N.chip('neutral', N.typeIcon(k.type), k.type) + N.chip('success', 'shield', 'Identity verified') + '</div>' +
        '<ul class="meta"><li>' + icon('calendar') + '<span>' + esc(N.when(k)) + '</span></li><li>' + icon('user') + '<span>Trainer: ' + esc(k.trainer ? TRAINERS[k.trainer].name : 'To be announced') + '</span></li></ul>' +
        joiningBlock(k, false) + N.calendarButtons(k) +
        '<h3>Booking IDs</h3><ul class="list">' + bks.map(b => '<li><span><strong>' + esc(b.id) + '</strong> · ' + esc(b.learner || 'Learner not assigned yet') + '</span>' + N.statusChip(b.learner ? 'Confirmed' : 'Not assigned yet') + '</li>').join('') + '</ul></section>' +
        '<section class="panel panel--alt stack" aria-labelledby="next-h"><h2 id="next-h" class="h3">What happens next</h2>' +
        '<ul class="meta"><li>' + icon('mail') + '<span>Each learner gets a booking notification with the ' + (k.type === 'Virtual' ? 'joining link' : 'address and directions') + ' and a calendar invite.</span></li>' +
        '<li>' + icon('bell') + '<span>Everyone booked gets automatic reminders:</span></li></ul>' + reminderList(k) +
        '<p class="note">Instructor-led classes don\'t use activation keys. The booking notification is your access to the class.</p>' +
        '<p class="tbc-note">Notification channels (email / SMS) and content. Cancellation and refund policy.</p></section>' +
        '<div class="row"><a class="btn btn--primary" href="my-training.html" data-visible-to="learner">Go to My Training</a>' +
        '<a class="btn btn--primary" href="order-detail.html?order=' + o.id + '" data-visible-to="purchaser">View order</a>' +
        '<a class="btn btn--outline" href="index.html">Browse more courses</a></div>';
    }
    N.refreshLinks();
    const a = $('#confirm-alert'); if (a) a.focus();
  }

  // ---------- Order detail (Purchaser) ----------
  function initOrders() {
    const mine = N.orders().filter(o => o.mine).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const list = $('#orders-list');
    if (!mine.length) { body.dataset.state = 'empty'; return; }
    const sel = mine.find(o => o.id === params.get('order')) || mine[0];
    list.innerHTML = '<div class="table-wrap"><table class="table"><caption>Your orders</caption><thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Course</th><th scope="col">Type</th><th scope="col">Places</th><th scope="col">Total</th><th scope="col">Payment</th></tr></thead><tbody>' +
      mine.map(o => '<tr><td><a href="order-detail.html?order=' + o.id + '"' + (o.id === sel.id ? ' aria-current="true"' : '') + '><strong>' + esc(o.id) + '</strong></a>' + (o.id === sel.id ? ' <span class="hint">(open)</span>' : '') + '</td>' +
        '<td>' + N.fmtShort(o.date) + '</td><td>' + esc(COURSES[o.course].title) + '</td><td>' + (o.kind === 'self' ? 'Self-paced' : esc(N.cls(o.classId).type)) + '</td>' +
        '<td>' + o.qty + '</td><td data-sample>' + money(o.qty * o.unit) + '</td><td>' + N.statusChip(o.payment) + '</td></tr>').join('') + '</tbody></table></div>';
    const c = COURSES[sel.course];
    const d = $('#order-detail');
    let html = '<div class="page-head"><div><p class="caption">Order ' + esc(sel.id) + ' · ' + N.fmtDate(sel.date) + '</p><h2>' + esc(c.title) + '</h2></div>' +
      '<div class="chip-row">' + N.statusChip(sel.payment) + N.chip('neutral', sel.kind === 'self' ? 'play' : N.typeIcon(N.cls(sel.classId).type), sel.kind === 'self' ? 'Self-paced' : N.cls(sel.classId).type) + '</div></div>';
    if (sel.kind === 'self') {
      const ks = N.keys().filter(k => k.order === sel.id);
      const used = ks.filter(k => N.purchaserKeyStatus(k) === 'Used').length;
      html += '<div class="kpi-split" role="group" aria-label="Key summary"><div><span class="kpi-number">' + ks.length + '</span><span class="caption">Keys in this order</span></div>' +
        '<div><span class="kpi-number">' + used + '</span><span class="caption">Used</span></div><div><span class="kpi-number">' + (ks.length - used) + '</span><span class="caption">Unused</span></div></div>' +
        '<p class="note">You can see whether each key has been used. Learner progress in Absorb LMS is not shared with purchasers.</p>' +
        '<div class="toolbar"><div class="segmented" role="group" aria-label="Show keys"><button type="button" aria-pressed="true" data-kf="all">All (' + ks.length + ')</button>' +
        '<button type="button" aria-pressed="false" data-kf="Unused">Unused (' + (ks.length - used) + ')</button><button type="button" aria-pressed="false" data-kf="Used">Used (' + used + ')</button></div>' +
        '<button type="button" class="btn btn--outline btn--sm" id="copy-unused">' + icon('list') + 'Copy unused keys</button>' +
        '<button type="button" class="btn btn--outline btn--sm" id="dl-keys">' + icon('download') + 'Download keys (CSV)</button></div>' +
        '<div class="table-wrap"><table class="table"><caption class="sr-only">Activation keys</caption><thead><tr><th scope="col">Activation key</th><th scope="col">Status</th><th scope="col">Activated on</th><th scope="col">Actions</th></tr></thead><tbody id="key-rows"></tbody></table></div>' +
        '<div class="row"><button type="button" class="btn btn--outline btn--sm" aria-disabled="true" disabled>' + icon('mail') + 'Resend key</button>' +
        '<button type="button" class="btn btn--outline btn--sm" aria-disabled="true" disabled>' + icon('swap') + 'Reassign key</button></div>' +
        '<p class="tbc-note">Whether purchasers can resend or reassign unused keys. The buttons above are shown for discussion only.</p>';
      d.innerHTML = html;
      const rows = f => { $('#key-rows').innerHTML = ks.filter(k => f === 'all' || N.purchaserKeyStatus(k) === f).map(k => '<tr><td><span class="key-code">' + esc(k.key) + '</span></td><td>' + N.statusChip(N.purchaserKeyStatus(k)) + '</td>' +
        '<td>' + (k.activatedOn ? N.fmtShort(k.activatedOn) : '–') + '</td><td><button type="button" class="btn btn--outline btn--sm" data-copy="' + esc(k.key) + '"' + (k.activatedOn ? ' disabled aria-disabled="true"' : '') + '>Copy<span class="sr-only"> key ' + esc(k.key) + '</span></button></td></tr>').join(''); };
      rows('all');
      $$('[data-kf]').forEach(b => b.addEventListener('click', () => { $$('[data-kf]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); rows(b.dataset.kf); }));
      const copy = t => { try { navigator.clipboard.writeText(t); } catch (e) { /* clipboard unavailable */ } };
      d.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) { copy(b.dataset.copy); N.toast('Key ' + b.dataset.copy + ' copied.'); } });
      $('#copy-unused').addEventListener('click', () => { const u = ks.filter(k => k.status === 'Unused').map(k => k.key); copy(u.join('\n')); N.toast(u.length + ' unused keys copied.'); });
      $('#dl-keys').addEventListener('click', () => N.download(sel.id + '-keys.csv', 'Activation key,Status,Activated on\n' + ks.map(k => k.key + ',' + N.purchaserKeyStatus(k) + ',' + (k.activatedOn || '')).join('\n'), 'text/csv'));
    } else {
      const k = N.cls(sel.classId);
      const bks = N.bookings().filter(b => b.order === sel.id);
      html += '<ul class="meta"><li>' + icon('calendar') + '<span>' + esc(N.when(k)) + '</span></li><li>' + icon(N.typeIcon(k.type)) + '<span>' + esc(N.where(k)) + '</span></li></ul>' +
        '<div class="table-wrap"><table class="table"><caption>Booked learners (' + bks.length + ')</caption><thead><tr><th scope="col">Booking ID</th><th scope="col">Learner</th><th scope="col">Email</th><th scope="col">Status</th></tr></thead><tbody>' +
        bks.map(b => '<tr><td>' + esc(b.id) + '</td><td>' + esc(b.learner || 'Not assigned yet') + '</td><td>' + esc(b.email || '–') + '</td><td>' +
          (b.learner ? N.statusChip(N.bookingStatus(b)) : N.statusChip('Not assigned yet') + ' <button type="button" class="btn btn--outline btn--sm" data-assign>Assign learner</button>') + '</td></tr>').join('') +
        '</tbody></table></div>' + (N.daysFromToday(k.date) >= 0 ? N.calendarButtons(k) : '') +
        '<p class="note">Each assigned learner gets a booking notification and reminders 2 weeks, 1 week and 24 hours before the class. There are no activation keys for instructor-led classes.</p>' +
        '<p class="tbc-note">Bulk assignment – whether learner details are entered at purchase or later. Cancellation and refund policy.</p>';
      d.innerHTML = html;
      d.addEventListener('click', e => { if (e.target.closest('[data-assign]')) N.toast('Prototype: a form to add the learner\'s name and email would open here (rule TBC).'); });
    }
    N.refreshLinks();
  }

  // ---------- On-site / fleet request ----------
  function initOnsite() {
    const sel = $('#os-course');
    sel.innerHTML = '<option value="">Choose a course</option>' + Object.keys(COURSES).filter(k => COURSES[k].format === 'instructor').map(k => '<option value="' + k + '">' + esc(COURSES[k].title) + '</option>').join('');
    if (COURSES[params.get('course')]) sel.value = params.get('course');
    const p = PEOPLE.purchaser;
    $('#os-shop').value = p.org; $('#os-contact').value = p.name; $('#os-email').value = p.email; $('#os-phone').value = p.phone;
    $('#os-address').value = '725 Lakeside Ave'; $('#os-city').value = 'Columbus'; $('#os-state').value = 'OH'; $('#os-zip').value = '43215';
    function renderMine() {
      const mine = N.requests().filter(r => r.org === p.org);
      $('#my-requests').innerHTML = mine.length ? '<ul class="list">' + mine.map(r => '<li><span><strong>' + esc(r.id) + '</strong> · ' + esc(COURSES[r.course].title) + ' · ' + r.staff + ' staff<br><span class="hint">Submitted ' + N.fmtShort(r.submitted) +
        (r.trainer ? ' · Trainer: ' + esc(TRAINERS[r.trainer].name) + ' · ' + N.fmtDate(r.date) : '') + '</span></span>' + N.statusChip(r.status) + '</li>').join('') + '</ul>'
        : '<p>You have no on-site requests yet.</p>';
    }
    renderMine();
    $('#onsite-form').addEventListener('submit', e => {
      e.preventDefault();
      const req = [['os-shop', 'Enter your shop or fleet name.'], ['os-contact', 'Enter a contact name.'], ['os-email', 'Enter a contact email.'], ['os-course', 'Choose a course.'],
        ['os-staff', 'Enter how many staff will attend.'], ['os-date', 'Choose a preferred date.'], ['os-address', 'Enter the street address.'], ['os-city', 'Enter the city.'], ['os-state', 'Choose the state.'], ['os-zip', 'Enter a 5-digit ZIP code.']];
      const bad = req.filter(r => {
        const el = $('#' + r[0]);
        let wrong = !el.value.trim();
        if (r[0] === 'os-email') wrong = !/.+@.+\..+/.test(el.value);
        if (r[0] === 'os-zip') wrong = !/^\d{5}$/.test(el.value);
        if (r[0] === 'os-staff') wrong = !(parseInt(el.value, 10) >= 1);
        if (r[0] === 'os-date') wrong = !el.value || N.daysFromToday(el.value) < 14;
        return !N.fieldError(el, wrong ? (r[0] === 'os-date' && el.value ? 'Choose a date at least 2 weeks from today.' : r[1]) : '');
      });
      const sum = $('#os-errors');
      if (bad.length) {
        sum.hidden = false;
        sum.innerHTML = icon('alert') + '<div><p><strong>Please fix ' + bad.length + ' field(s):</strong></p><ul>' + bad.map(r => '<li><a href="#' + r[0] + '">' + esc($('label[for="' + r[0] + '"]').textContent.trim()) + '</a></li>').join('') + '</ul></div>';
        sum.focus(); return;
      }
      sum.hidden = true;
      const id = store.next('OSR-NA-');
      const r = { id, submitted: N.TODAY_ISO, org: $('#os-shop').value.trim(), contact: $('#os-contact').value.trim(), email: $('#os-email').value.trim(), phone: $('#os-phone').value.trim(),
        course: sel.value, staff: parseInt($('#os-staff').value, 10), address: $('#os-address').value.trim() + ', ' + $('#os-city').value.trim() + ', ' + $('#os-state').value + ' ' + $('#os-zip').value,
        city: $('#os-city').value.trim() + ', ' + $('#os-state').value, tz: $('#os-tz').value, preferred: $('#os-date').value, notes: $('#os-notes').value.trim(), status: 'Submitted' };
      store.update(s => { s.requests.push(r); });
      $('#onsite-form').hidden = true;
      const ok = $('#os-success'); ok.hidden = false;
      $('#os-success-text').textContent = 'Request ' + id + ' for ' + r.staff + ' staff (' + COURSES[r.course].title + ') is on its way to our training team.';
      ok.focus();
      renderMine();
    });
  }

  // ---------- My Training (Learner) ----------
  function initMyTraining() {
    const myB = N.bookings().filter(b => b.email === PEOPLE.learner.email);
    const upcoming = myB.filter(b => N.bookingStatus(b) === 'Confirmed').map(b => Object.assign({ c: N.cls(b.classId) }, b)).sort((a, b) => a.c.date.localeCompare(b.c.date));
    const past = myB.filter(b => N.bookingStatus(b) !== 'Confirmed').map(b => Object.assign({ c: N.cls(b.classId) }, b));
    const selfp = N.keys().filter(k => k.by === PEOPLE.learner.email && k.status !== 'Unused');
    const tabs = $$('[role="tab"]');
    const counts = { upcoming: upcoming.length, past: past.length, self: selfp.length };
    tabs.forEach(t => { t.querySelector('[data-count]').textContent = counts[t.dataset.tab]; });
    const empty = (ic, h, p, a) => '<div class="empty-state">' + icon(ic) + '<h3>' + h + '</h3><p>' + p + '</p>' + a + '</div>';
    $('#panel-upcoming').innerHTML = upcoming.length ? '<ul class="stack plain-list">' + upcoming.map(b => {
      const c = b.c, d = N.daysFromToday(c.date);
      return '<li class="panel stack"><div class="row row--between"><div class="chip-row">' + N.statusChip('Confirmed') + N.chip('neutral', N.typeIcon(c.type), c.type) + '</div><span class="caption">' + (d === 0 ? 'Today' : d === 1 ? 'Starts tomorrow' : 'Starts in ' + d + ' days') + '</span></div>' +
        '<h3>' + esc(COURSES[c.course].title) + '</h3><ul class="meta"><li>' + icon('calendar') + '<span>' + esc(N.when(c)) + '</span></li><li>' + icon('user') + '<span>Trainer: ' + esc(c.trainer ? TRAINERS[c.trainer].name : 'To be announced') + '</span></li>' +
        '<li>' + icon('receipt') + '<span>Booking ' + esc(b.id) + '</span></li></ul>' + joiningBlock(c, true) +
        '<details><summary>Reminders for this class</summary>' + reminderList(c) + '</details>' + N.calendarButtons(c) +
        '<p class="tbc-note">Cancellation and refund policy – Cancel booking is not shown until the policy is agreed.</p></li>';
    }).join('') + '</ul>' : empty('calendar', 'No upcoming classes', 'Book an in-person or virtual class and it will appear here.', '<a class="btn btn--secondary" href="index.html">Browse courses</a>');
    $('#panel-past').innerHTML = past.length ? '<ul class="list">' + past.map(b => '<li><span><strong>' + esc(COURSES[b.c.course].title) + '</strong><br><span class="hint">' + esc(N.when(b.c)) + ' · ' + esc(N.where(b.c)) + '</span></span>' + N.statusChip(N.bookingStatus(b)) + '</li>').join('') + '</ul>'
      : empty('check', 'No past training yet', 'Classes you have attended will appear here.', '');
    $('#panel-self').innerHTML = (selfp.length ? '<ul class="stack plain-list">' + selfp.map(k => {
      const d = N.daysFromToday(k.expires);
      const st = k.status === 'Used' ? (k.expiringSoon ? N.chip('warning', 'clock', 'Access ends in ' + d + ' days') : N.statusChip('Active')) : N.chip('error', 'alert', 'Access ended');
      return '<li class="panel stack"><div class="chip-row">' + N.chip('neutral', 'play', 'Self-paced') + st + '</div><h3>' + esc(COURSES[k.course].title) + '</h3>' +
        '<ul class="meta"><li>' + icon('key') + '<span>Activated ' + N.fmtDate(k.activatedOn) + ' with key <span class="key-code">' + esc(k.key) + '</span></span></li>' +
        '<li>' + icon('calendar') + '<span><strong>Access until ' + N.fmtDate(k.expires) + '</strong> (1 year from activation)</span></li></ul>' +
        (k.status === 'Used' ? '<a class="btn btn--primary" href="#" data-absorb>' + icon('external') + 'Open in Absorb LMS</a>' : '<p>Your access has ended. Ask your purchaser or the training team for a new key.</p>') + '</li>';
    }).join('') + '</ul>' : empty('play', 'No self-paced courses yet', 'Got an activation key from your employer? Redeem it to start a self-paced course.', '')) +
      '<div class="panel panel--alt row row--between"><p class="grow" style="margin:0">Have an activation key?</p><a class="btn btn--secondary" href="redeem-key.html">Redeem a key</a></div>';
    const choose = name => tabs.forEach(t => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
    tabs.forEach(t => t.addEventListener('click', () => choose(t.dataset.tab)));
    $('.tabs').addEventListener('keydown', e => {
      const i = tabs.indexOf(document.activeElement); if (i < 0) return;
      const n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : -1;
      if (n > -1) { tabs[n].focus(); choose(tabs[n].dataset.tab); }
    });
    choose(params.get('tab') === 'self-paced' ? 'self' : params.get('tab') === 'past' ? 'past' : 'upcoming');
    N.refreshLinks();
  }

  // ---------- Redeem key (Learner) ----------
  function initRedeem() {
    const input = $('#key-input');
    if (params.get('key')) input.value = params.get('key');
    $('#redeem-form').addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value.trim().toUpperCase().replace(/\s+/g, '');
      $('#redeem-success').hidden = true;
      if (!/^[A-Z]{3}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(v)) { N.fieldError(input, 'Enter the key exactly as shown, for example DAE-7H3K-Q9MP.'); input.focus(); return; }
      const k = N.keys().find(x => x.key === v);
      let err = '';
      if (!k) err = 'We don\'t recognize this key. Check for typos, or ask the person who bought it to send it again.';
      else if (k.status === 'Deactivated') err = 'This key has been deactivated. Contact the training team at na-training@example.com.';
      else if (k.status === 'Expired') err = 'This key expired on ' + N.fmtDate(k.expires) + '. Ask your purchaser for a new key.';
      else if (k.status === 'Used' && k.by !== PEOPLE.learner.email) err = 'This key has already been used by another learner. Each key works for one person only.';
      else if (k.status === 'Used') err = 'You already activated this key. Your access runs until ' + N.fmtDate(k.expires) + '.';
      if (err) { N.fieldError(input, err); input.focus(); return; }
      N.fieldError(input, '');
      const btn = $('#redeem-btn'); btn.disabled = true; btn.textContent = 'Activating…';
      setTimeout(() => {
        store.update(s => { s.activations[v] = { activatedOn: N.TODAY_ISO, by: PEOPLE.learner.email }; s.signedIn = true; });
        btn.disabled = false; btn.textContent = 'Activate key';
        const c = COURSES[k.course];
        $('#rs-title').textContent = c.title + ' is ready';
        $('#rs-until').textContent = N.fmtDate(N.addYear(N.TODAY_ISO));
        $('#rs-key').textContent = v;
        const ok = $('#redeem-success'); ok.hidden = false; ok.focus();
      }, 500);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    N.renderChrome();
    const init = { index: initCatalogue, 'course-detail': initCourseDetail, 'sign-in': initSignIn, checkout: initCheckout, confirmation: initConfirmation,
      'order-detail': initOrders, 'onsite-request': initOnsite, 'my-training': initMyTraining, 'redeem-key': initRedeem }[N.page];
    if (init) init();
    document.addEventListener('proto:role', () => { N.renderChrome(); });
  });
})();
