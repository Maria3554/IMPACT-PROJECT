/* NA prototype – Trainer and Training Administrator screens. Depends on na-core.js (window.NA). */
(function () {
  'use strict';
  const N = window.NA;
  const { $, $$, esc, icon, money, COURSES, TRAINERS, PEOPLE, store, params } = N;
  const body = document.body;
  const ME = PEOPLE.trainer.id;

  const upcoming = () => N.classes().filter(c => N.daysFromToday(c.endDate || c.date) >= 0 && ['Cancelled', 'Completed'].indexOf(c.status) === -1)
    .sort((a, b) => a.date.localeCompare(b.date));
  const booked = c => c.bookedTotal + ' / ' + c.seats;
  const classLink = (c, text) => '<a href="trainer-class.html?class=' + c.id + '">' + esc(text || COURSES[c.course].title) + '</a>';
  const conflictsFor = (trainer, date, exceptId) => N.classes().filter(c => c.trainer === trainer && c.id !== exceptId && c.status !== 'Cancelled' &&
    (c.date === date || c.endDate === date));
  function showTrainerSubjects(select, output) {
    const trainer = TRAINERS[select.value];
    if (!trainer) { output.textContent = ''; return; }
    const subjects = (trainer.subjects || []).filter(id => COURSES[id]).map(id => COURSES[id].title);
    const delivery = trainer.deliveryTypes || [];
    output.textContent = 'Teaching subjects: ' + (subjects.join(', ') || 'Not specified') +
      '. Delivery: ' + (delivery.join(', ') || 'Not specified') + '. Subject fit is not enforced.';
  }

  // ---------- Assign-trainer dialog (Admin: open classes and on-site requests) ----------
  function assignDialog(onDone) {
    const dlg = $('#assign-dialog'); if (!dlg) return null;
    const form = $('#assign-form', dlg);
    $('#as-trainer').innerHTML = '<option value="">Choose a trainer</option>' + Object.keys(TRAINERS).map(t =>
      '<option value="' + esc(t) + '">' + esc(TRAINERS[t].name) + ' (' + esc(TRAINERS[t].base) + ')</option>').join('');
    function check() {
      const t = $('#as-trainer').value, d = dlg._kind === 'request' ? $('#as-date').value : dlg._date;
      showTrainerSubjects($('#as-trainer'), $('#as-trainer-subjects'));
      const c = t && d ? conflictsFor(t, d, dlg._id) : [];
      $('#as-conflict').hidden = !c.length;
      if (c.length) $('#as-conflict-text').textContent = TRAINERS[t].name + ' already teaches ' + COURSES[c[0].course].title + ' on ' + N.fmtDate(d) + '. You can still assign.';
    }
    $('#as-trainer').addEventListener('change', check);
    $('#as-date').addEventListener('change', check);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const t = $('#as-trainer').value;
      if (!N.fieldError($('#as-trainer'), t ? '' : 'Choose a trainer.')) return;
      if (dlg._kind === 'request' && !N.fieldError($('#as-date'), $('#as-date').value ? '' : 'Choose the class date.')) return;
      if (dlg._kind === 'class') store.update(s => { s.claims[dlg._id] = t; });
      else {
        const classId = 'C-OS-' + dlg._id.replace(/\D/g, '');
        store.update(s => { s.requestUpdates[dlg._id] = { status: 'Trainer assigned', trainer: t, date: $('#as-date').value, start: $('#as-start').value, classId }; });
      }
      dlg.close();
      N.toast(TRAINERS[t].name + ' assigned. ' + (dlg._kind === 'request' ? 'The on-site class now shows on their dashboard and the shop is notified.' : 'The trainer is notified.'));
      onDone();
    });
    return {
      open(kind, id, opener) {
        dlg._kind = kind; dlg._id = id;
        $('#as-trainer').value = ''; N.fieldError($('#as-trainer'), ''); N.fieldError($('#as-date'), '');
        $('#as-trainer-subjects').textContent = '';
        $('#as-date-wrap').hidden = kind !== 'request';
        if (kind === 'class') {
          const c = N.cls(id); dlg._date = c.date;
          $('#as-h').textContent = 'Assign a trainer';
          $('#as-context').innerHTML = '<strong>' + esc(COURSES[c.course].title) + '</strong><br>' + esc(N.when(c)) + ' · ' + esc(N.where(c)) + ' · ' + booked(c) + ' booked';
        } else {
          const r = N.requests().find(x => x.id === id); dlg._date = null;
          $('#as-h').textContent = 'Assign a trainer to on-site request ' + id;
          $('#as-context').innerHTML = '<strong>' + esc(r.org) + '</strong> · ' + esc(COURSES[r.course].title) + ' · ' + r.staff + ' staff<br>' + esc(r.address) +
            '<br>Preferred date: ' + N.fmtDate(r.preferred) + (r.notes ? '<br>Note from shop: ' + esc(r.notes) : '');
          $('#as-date').value = r.preferred;
        }
        $('#as-conflict').hidden = true;
        N.openDialog(dlg, opener);
      }
    };
  }

  // ---------- Trainer dashboard ----------
  function initTrainerDashboard() {
    function render() {
      const all = upcoming();
      const mine = all.filter(c => c.trainer === ME && c.status !== 'Draft');
      const open = all.filter(c => !c.trainer && !c.private && c.status !== 'Draft');
      $('#kpis').innerHTML = '<div><span class="kpi-number">' + mine.length + '</span><span class="caption">My upcoming classes</span></div>' +
        '<div><span class="kpi-number">' + mine.reduce((n, c) => n + c.bookedTotal, 0) + '</span><span class="caption">Learners booked on my classes</span></div>' +
        '<div><span class="kpi-number">' + open.length + '</span><span class="caption">Classes open to claim</span></div>';
      $('#my-classes').innerHTML = mine.length ? '<ul class="list">' + mine.map(c => '<li><span class="grow"><strong>' + classLink(c) + '</strong><br>' +
        '<span class="hint">' + esc(N.when(c)) + ' · ' + icon(N.typeIcon(c.type)) + ' ' + esc(N.typeLabel(c)) + ' · ' + esc(N.where(c)) + '</span></span>' +
        '<span class="chip-row">' + (c.onsite ? N.chip('neutral', 'truck', 'On-site') : '') + N.statusChip(N.classStatus(c)) + '<span>' + booked(c) + ' booked</span></span></li>').join('') + '</ul>'
        : '<div class="empty-state">' + icon('calendar') + '<h3>No classes assigned to you yet</h3><p>Claim an open class below or schedule a new one.</p></div>';
      $('#open-classes').innerHTML = open.length ? '<ul class="list">' + open.map(c => '<li><span class="grow"><strong>' + esc(COURSES[c.course].title) + '</strong><br>' +
        '<span class="hint">' + esc(N.when(c)) + ' · ' + esc(c.type) + ' · ' + esc(N.where(c)) + ' · ' + booked(c) + ' booked</span></span>' +
        '<button type="button" class="btn btn--secondary btn--sm" data-claim="' + c.id + '">Claim class<span class="sr-only">: ' + esc(COURSES[c.course].title) + ', ' + esc(N.dateLabel(c)) + '</span></button></li>').join('') + '</ul>'
        : '<div class="empty-state">' + icon('check') + '<h3>No open classes right now</h3><p>When a class is published without a trainer, it appears here.</p></div>';
      N.refreshLinks();
    }
    const dlg = $('#claim-dialog');
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-claim]'); if (!b) return;
      const c = N.cls(b.dataset.claim);
      dlg._id = c.id;
      $('#claim-context').innerHTML = '<strong>' + esc(COURSES[c.course].title) + '</strong><br>' + esc(N.when(c)) + '<br>' + esc(c.type === 'Virtual' ? 'Live online' : c.venue) + '<br>' + booked(c) + ' booked';
      const conf = conflictsFor(ME, c.date, c.id);
      $('#claim-conflict').hidden = !conf.length;
      if (conf.length) $('#claim-conflict-text').textContent = 'You already teach ' + COURSES[conf[0].course].title + ' on this date.';
      N.openDialog(dlg, b);
    });
    $('#claim-confirm').addEventListener('click', () => {
      store.update(s => { s.claims[dlg._id] = ME; });
      dlg._opener = $('#my-h');
      dlg.close();
      render();
      N.toast('Class claimed. It now appears under My classes.');
    });
    render();
  }

  // ---------- Class detail (Trainer / Admin) ----------
  function initTrainerClass() {
    const c = N.cls(params.get('class')) || N.cls('C-1101');
    const course = COURSES[c.course];
    document.title = course.title + ' – class detail (prototype)';
    $('#c-title').textContent = course.title;
    $('#c-chips').innerHTML = N.statusChip(N.classStatus(c)) + N.chip('neutral', N.typeIcon(c.type), N.typeLabel(c)) + N.statusChip(c.trainer ? 'Assigned' : 'Open to claim');
    const req = c.request ? N.requests().find(r => r.id === c.request) : null;
    $('#c-facts').innerHTML = '<li>' + icon('calendar') + '<span>' + esc(N.when(c)) + '</span></li>' +
      '<li>' + icon('user') + '<span>Trainer: ' + esc(N.trainerName(c)) + '</span></li>' +
      '<li>' + icon('users') + '<span>' + booked(c) + ' booked · ' + esc(N.seatsText(c)) + '</span></li>' +
      '<li>' + icon('tag') + '<span>' + esc(course.code) + ' · Class ' + esc(c.id) + '</span></li>';
    $('#c-where').innerHTML = c.type === 'Virtual'
      ? '<h2 class="h3">Joining details</h2><p>' + icon('monitor') + ' Live online. Meeting link: <span class="key-code" data-sample>' + esc(c.link) + '</span></p><a class="btn btn--primary" href="#" data-start>Start the virtual class</a><p class="hint">Learners get this link in their booking notification and reminders.</p>'
      : '<h2 class="h3">Location</h2><p>' + icon('pin') + ' <strong>' + esc(c.venue) + '</strong></p>' +
        (req ? '<p>Shop contact: ' + esc(req.contact) + ' · <a href="tel:' + esc(req.phone) + '">' + esc(req.phone) + '</a> · <a href="mailto:' + esc(req.email) + '">' + esc(req.email) + '</a></p>' + (req.notes ? '<p class="note">Note from the shop: ' + esc(req.notes) + '</p>' : '') : '') +
        '<a class="btn btn--outline" href="#" data-map>Open in maps</a>';
    const list = N.attendees(c);
    $('#att-count').textContent = list.length;
    if (!list.length) { body.dataset.state = 'empty'; if (window.PrototypeShell) window.PrototypeShell.setState('empty'); }
    $('#att-rows').innerHTML = list.map((a, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(a.name) + '</td><td>' + esc(a.shop || '–') + '</td><td>' + esc(a.email || '–') + '</td><td>' + esc(a.booking) + '</td>' +
      '<td>' + (a.unassigned ? N.statusChip('Not assigned yet') : N.chip('success', 'shield', 'Verified')) + '</td></tr>').join('');
    $('#dl-att').addEventListener('click', () => N.download(c.id + '-attendees.csv', 'Name,Shop,Email,Booking ID\n' + list.map(a => [a.name, a.shop, a.email, a.booking].join(',')).join('\n'), 'text/csv'));
    $('#c-reminders').innerHTML = [['Booking notification + calendar invite', null], ['2 weeks before', N.addDays(c.date, -14)], ['1 week before', N.addDays(c.date, -7)], ['24 hours before', N.addDays(c.date, -1)]]
      .map(r => '<li><span>' + r[0] + (r[1] ? ' – ' + N.fmtShort(r[1]) : ' – on booking') + '</span>' +
        (!r[1] || N.daysFromToday(r[1]) < 0 ? N.chip('success', 'check', 'Sent') : N.chip('neutral', 'clock', 'Scheduled')) + '</li>').join('');
    document.addEventListener('click', e => {
      if (e.target.closest('[data-start]')) { e.preventDefault(); N.toast('Prototype: the meeting tool would open here.'); }
      if (e.target.closest('[data-map]')) { e.preventDefault(); N.toast('Prototype: the address would open in maps.'); }
    });
  }

  // ---------- Admin dashboard ----------
  function initAdminDashboard() {
    const assign = assignDialog(render);
    function render() {
      const up = upcoming().filter(c => c.status !== 'Draft');
      const open = up.filter(c => !c.trainer && !c.private);
      const low = up.filter(c => !c.private && c.bookedTotal / c.seats < 0.35 && N.daysFromToday(c.date) <= 60);
      const ks = N.keys();
      const expired = ks.filter(k => k.status === 'Expired');
      const expiring = ks.filter(k => k.expiringSoon);
      const reqs = N.requests().filter(r => r.status === 'Submitted');
      $('#kpis').innerHTML = '<div><span class="kpi-number">' + up.length + '</span><span class="caption">Upcoming classes</span></div>' +
        '<div><span class="kpi-number">' + up.reduce((n, c) => n + c.bookedTotal, 0) + '</span><span class="caption">Seats booked on upcoming classes</span></div>' +
        '<div><span class="kpi-number">' + open.length + '</span><span class="caption">Classes without a trainer</span></div>' +
        '<div><span class="kpi-number">' + expired.length + '</span><span class="caption">Expired keys still active in Absorb</span></div>';
      const items = [];
      reqs.forEach(r => items.push('<li><span class="grow">' + N.chip('warning', 'truck', 'On-site request') + ' <strong>' + esc(r.org) + '</strong> – ' + esc(COURSES[r.course].title) + ', ' + r.staff + ' staff<br>' +
        '<span class="hint">' + esc(r.city) + ' · Preferred ' + N.fmtDate(r.preferred) + ' · Submitted ' + N.fmtShort(r.submitted) + '</span></span>' +
        '<button type="button" class="btn btn--secondary btn--sm" data-assign-request="' + r.id + '">Assign trainer<span class="sr-only"> to request ' + r.id + '</span></button></li>'));
      open.forEach(c => items.push('<li><span class="grow">' + N.statusChip('Open to claim') + ' <strong>' + esc(COURSES[c.course].title) + '</strong><br>' +
        '<span class="hint">' + esc(N.when(c)) + ' · ' + esc(N.where(c)) + ' · ' + booked(c) + ' booked' + (c.openSince ? ' · open since ' + N.fmtShort(c.openSince) : '') + '</span></span>' +
        '<button type="button" class="btn btn--secondary btn--sm" data-assign-class="' + c.id + '">Assign trainer<span class="sr-only"> to ' + esc(COURSES[c.course].title) + '</span></button></li>'));
      low.forEach(c => items.push('<li><span class="grow">' + N.chip('warning', 'users', 'Low bookings') + ' <strong>' + esc(COURSES[c.course].title) + '</strong><br>' +
        '<span class="hint">' + esc(N.when(c)) + ' · ' + esc(N.where(c)) + ' · only ' + booked(c) + ' booked</span></span>' +
        '<a class="btn btn--outline btn--sm" href="admin-bookings.html?class=' + c.id + '">View bookings</a></li>'));
      if (expired.length) items.push('<li><span class="grow">' + N.statusChip('Expired') + ' <strong>' + expired.length + ' activation keys have expired</strong> but are still active in Absorb LMS<br><span class="hint">Absorb does not deactivate expired keys automatically.</span></span>' +
        '<a class="btn btn--secondary btn--sm" href="admin-keys.html?filter=expired">Review expired keys</a></li>');
      if (expiring.length) items.push('<li><span class="grow">' + N.chip('warning', 'clock', 'Expiring soon') + ' <strong>' + expiring.length + ' keys expire in the next 30 days</strong></span>' +
        '<a class="btn btn--outline btn--sm" href="admin-keys.html?filter=expiring">View keys</a></li>');
      $('#attention').innerHTML = items.length ? '<ul class="list">' + items.join('') + '</ul>'
        : '<div class="empty-state">' + icon('checkCircle') + '<h3>Nothing needs attention</h3><p>All classes have trainers and no keys need action.</p></div>';
      $('#att-count').textContent = items.length;
      $('#upcoming-rows').innerHTML = up.slice(0, 8).map(c => '<tr><td>' + classLink(c) + (c.onsite ? '<br><span class="hint">On-site · ' + esc(c.org) + '</span>' : '') + '</td><td>' + esc(N.dateLabel(c)) + '<br><span class="hint">' + esc(c.start + ' ' + c.tz) + '</span></td>' +
        '<td>' + esc(N.typeLabel(c)) + '</td><td>' + (c.trainer ? esc(TRAINERS[c.trainer].name) : N.statusChip('Open to claim')) + '</td><td>' + booked(c) + '</td><td>' + N.statusChip(N.classStatus(c)) + '</td></tr>').join('');
      N.refreshLinks();
    }
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-assign-class]'), r = e.target.closest('[data-assign-request]');
      if (a) assign.open('class', a.dataset.assignClass, a);
      if (r) assign.open('request', r.dataset.assignRequest, r);
    });
    $('#sync-now').addEventListener('click', e => syncNow(e.currentTarget));
    render();
  }
  function syncNow(btn) {
    btn.disabled = true; const t = btn.innerHTML; btn.textContent = 'Syncing with Absorb…';
    setTimeout(() => { btn.disabled = false; btn.innerHTML = t; $$('[data-last-sync]').forEach(el => { el.textContent = 'Mon, Jan 11, 2027, 9:00 AM ET'; });
      N.toast('Sync complete. 3 self-paced courses checked, no changes found.'); }, 900);
  }

  // ---------- Instructor-led and self-paced courses ----------
  function initCourses() {
    const all = N.classes();
    function render() {
      const q = $('#c-q').value.trim().toLowerCase(), f = $('#c-format').value;
      const rows = Object.keys(COURSES).filter(k => {
        const c = COURSES[k];
        return (!q || (c.title + ' ' + c.code + ' ' + (c.absorbId || '')).toLowerCase().indexOf(q) > -1) && (!f || c.format === f);
      });
      $('#c-count').textContent = rows.length + ' of ' + Object.keys(COURSES).length + ' courses';
      $('#course-rows').innerHTML = rows.length ? rows.map(k => {
        const c = COURSES[k];
        const n = all.filter(x => x.course === k && N.daysFromToday(x.date) >= 0 && x.status !== 'Cancelled').length;
        const kc = N.keys().filter(x => x.course === k);
        return '<tr><td><strong>' + esc(c.title) + '</strong><br><span class="hint">' + esc(c.code) + '</span></td><td>' + (c.format === 'self' ? 'Self-paced' : 'Instructor-led') + '</td>' +
          '<td>' + esc(c.duration) + '</td><td>' + (c.format === 'self' ? esc(c.absorbId) + '<br>' + N.statusChip('Imported from Absorb') : N.statusChip('Created in portal')) + '</td><td>' + N.statusChip('Active') + '</td>' +
          '<td>' + (c.format === 'self' ? kc.length + ' keys sold' : n + ' upcoming') + '</td>' +
          '<td>' + (c.format === 'self' ? '<a class="btn btn--outline btn--sm" href="admin-keys.html?course=' + k + '">View keys</a>'
            : '<a class="btn btn--secondary btn--sm" href="admin-class-editor.html?course=' + k + '">Schedule class<span class="sr-only">: ' + esc(c.title) + '</span></a>') + '</td></tr>';
      }).join('') : '<tr><td colspan="7"><div class="empty-state">' + icon('search') + '<h3>No courses match</h3><p>Try another search term.</p></div></td></tr>';
      N.refreshLinks();
    }
    $('#c-q').addEventListener('input', render);
    $('#c-format').addEventListener('change', render);
    $('#sync-now').addEventListener('click', e => syncNow(e.currentTarget));
    const dialog = $('#create-course-dialog');
    const form = $('#create-course-form');
    $('#create-course').addEventListener('click', e => {
      form.reset();
      form.querySelectorAll('[aria-invalid="true"]').forEach(input => N.fieldError(input, ''));
      $('#new-course-error').hidden = true;
      N.openDialog(dialog, e.currentTarget);
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const title = $('#new-course-title').value.trim();
      const code = $('#new-course-code').value.trim().toUpperCase();
      const duration = $('#new-course-duration').value.trim();
      const priceValue = $('#new-course-price').value;
      const price = Number(priceValue);
      const summary = $('#new-course-summary').value.trim();
      const outcome = $('#new-course-outcome').value.trim();
      const audience = $('#new-course-audience').value.trim();
      const prerequisite = $('#new-course-prerequisite').value.trim();
      const codeTaken = Object.values(COURSES).some(course => course.code.toUpperCase() === code);
      const checks = [
        N.fieldError($('#new-course-title'), title ? '' : 'Enter a course name.'),
        N.fieldError($('#new-course-code'), !/^[A-Z0-9][A-Z0-9-]{1,39}$/.test(code) ? 'Use 2–40 letters, numbers or hyphens, starting with a letter or number.' : codeTaken ? 'This course code is already in use.' : ''),
        N.fieldError($('#new-course-duration'), duration ? '' : 'Enter the course duration.'),
        N.fieldError($('#new-course-price'), priceValue !== '' && Number.isFinite(price) && price >= 0 && !$('#new-course-price').validity.stepMismatch ? '' : 'Enter a valid price of zero or more, with no more than two decimal places.'),
        N.fieldError($('#new-course-summary'), summary ? '' : 'Enter a course description.'),
        N.fieldError($('#new-course-outcome'), outcome ? '' : 'Enter a learning outcome.'),
        N.fieldError($('#new-course-audience'), audience ? '' : 'Enter who the course is for.'),
        N.fieldError($('#new-course-prerequisite'), prerequisite ? '' : 'Enter the prerequisites, or write None.')
      ];
      if (checks.includes(false)) { form.querySelector('[aria-invalid="true"]').focus(); return; }
      if (body.dataset.role !== 'admin') {
        $('#new-course-error').textContent = 'Only the Training Administrator can create an instructor-led course.';
        $('#new-course-error').hidden = false;
        return;
      }
      let course;
      store.update(s => {
        s.seq += 1;
        course = { id: 'CUSTOM-' + s.seq, code, title, format: 'instructor', duration, price, summary,
          learn: [outcome], who: audience, prereq: prerequisite, img: 'Course image placeholder: ' + title };
        s.courses.push(course);
      });
      if (!store.get().courses.some(item => item.id === course.id)) {
        $('#new-course-error').textContent = 'The course could not be saved in browser storage. Check browser storage and try again.';
        $('#new-course-error').hidden = false;
        return;
      }
      COURSES[course.id] = course;
      $('#c-q').value = ''; $('#c-format').value = '';
      $('#course-created-message').textContent = course.title + ' was created. Schedule an in-person or virtual class to make it bookable.';
      $('#schedule-created').href = 'admin-class-editor.html?course=' + encodeURIComponent(course.id);
      $('#course-created').hidden = false;
      dialog.close();
      render();
      $('#schedule-created').focus();
    });
    render();
  }

  // ---------- Create / publish class ----------
  function initClassEditor() {
    const isTrainer = () => body.dataset.role === 'trainer';
    const sel = $('#ce-course');
    sel.innerHTML = '<option value="">Choose a course</option>' + Object.keys(COURSES).filter(k => COURSES[k].format === 'instructor')
      .map(k => '<option value="' + k + '">' + esc(COURSES[k].title) + ' (' + esc(COURSES[k].code) + ')</option>').join('');
    $('#ce-trainer').innerHTML = '<option value="">Open to claim – any trainer can claim it</option>' + Object.keys(TRAINERS).map(t => '<option value="' + t + '">' + esc(TRAINERS[t].name) + ' (' + esc(TRAINERS[t].base) + ')</option>').join('');
    $('#ce-venue').innerHTML = Object.keys(N.VENUES).map(v => '<option value="' + esc(v) + '">' + esc(N.VENUES[v].venue) + '</option>').join('') + '<option value="other">Other address</option>';
    if (COURSES[params.get('course')]) sel.value = params.get('course');
    function roleDefaults() {
      if (isTrainer()) { $('#ce-trainer').value = ME; }
      showTrainerSubjects($('#ce-trainer'), $('#ce-trainer-subjects'));
      $('#trainer-approval').hidden = !isTrainer();
    }
    function courseInfo() {
      const c = COURSES[sel.value];
      $('#ce-course-info').innerHTML = c ? N.statusChip('Created in portal') + '<p class="hint">' + esc(c.duration) + ' · ' + esc(c.code) + '. Instructor-led course details are managed in the portal.</p>' : '';
      if (c && !$('#ce-price').dataset.touched) $('#ce-price').value = c.price;
      if (c && c.endDate) { /* single-day sample courses */ }
      $('#ce-end-date-wrap').hidden = !(c && c.duration === '2 days');
    }
    function typeSync() {
      const virtual = $('#ce-type-virtual').checked;
      $('#ce-inperson').hidden = virtual; $('#ce-virtual').hidden = !virtual;
      $('#ce-other-wrap').hidden = virtual || $('#ce-venue').value !== 'other';
      if (!virtual && N.VENUES[$('#ce-venue').value]) $('#ce-tz').value = N.VENUES[$('#ce-venue').value].tz;
    }
    function conflict() {
      const t = $('#ce-trainer').value, d = $('#ce-date').value;
      showTrainerSubjects($('#ce-trainer'), $('#ce-trainer-subjects'));
      const c = t && d ? conflictsFor(t, d) : [];
      $('#ce-conflict').hidden = !c.length;
      if (c.length) $('#ce-conflict-text').textContent = TRAINERS[t].name + ' already teaches ' + COURSES[c[0].course].title + ' on ' + N.fmtDate(d) + '. Check before publishing.';
    }
    sel.addEventListener('change', courseInfo);
    $$('[name="ce-type"]').forEach(r => r.addEventListener('change', typeSync));
    $('#ce-venue').addEventListener('change', typeSync);
    $('#ce-trainer').addEventListener('change', conflict);
    $('#ce-date').addEventListener('change', conflict);
    $('#ce-price').addEventListener('input', e => { e.target.dataset.touched = '1'; });
    document.addEventListener('proto:role', roleDefaults);
    function validate() {
      const virtual = $('#ce-type-virtual').checked;
      const checks = [
        ['ce-course', sel.value ? '' : 'Choose a course.'],
        ['ce-date', !$('#ce-date').value ? 'Choose the class date.' : N.daysFromToday($('#ce-date').value) < 1 ? 'Choose a date after today.' : ''],
        ['ce-start', $('#ce-start').value ? '' : 'Enter a start time.'],
        ['ce-end', !$('#ce-end').value ? 'Enter an end time.' : $('#ce-end').value <= $('#ce-start').value && !$('#ce-end-date').value ? 'End time must be after the start time.' : ''],
        ['ce-seats', parseInt($('#ce-seats').value, 10) >= 1 ? '' : 'Enter the number of seats (1 or more).'],
        ['ce-price', parseFloat($('#ce-price').value) >= 0 ? '' : 'Enter a price per place in USD.']
      ];
      if (virtual) checks.push(['ce-link', /^https?:\/\/\S+$/.test($('#ce-link').value) ? '' : 'Enter the meeting link, starting with https://']);
      else if ($('#ce-venue').value === 'other') checks.push(['ce-address', $('#ce-address').value.trim() ? '' : 'Enter the full address.']);
      const bad = checks.filter(c => !N.fieldError($('#' + c[0]), c[1]));
      const sum = $('#ce-errors');
      if (bad.length) {
        sum.hidden = false;
        sum.innerHTML = icon('alert') + '<div><p><strong>Please fix ' + bad.length + ' field(s) before you continue:</strong></p><ul>' + bad.map(c => '<li><a href="#' + c[0] + '">' + esc($('label[for="' + c[0] + '"]').textContent.trim()) + '</a></li>').join('') + '</ul></div>';
        sum.focus(); return null;
      }
      sum.hidden = true;
      const t12 = v => { let [h, m] = v.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + String(m).padStart(2, '0') + ' ' + ap; };
      const venueKey = $('#ce-venue').value;
      const c = { course: sel.value, type: virtual ? 'Virtual' : 'In-person', date: $('#ce-date').value, start: t12($('#ce-start').value), end: t12($('#ce-end').value), tz: $('#ce-tz').value,
        seats: parseInt($('#ce-seats').value, 10), booked: 0, price: parseFloat($('#ce-price').value), trainer: $('#ce-trainer').value || null, createdBy: body.dataset.role };
      if ($('#ce-end-date').value && !$('#ce-end-date-wrap').hidden) c.endDate = $('#ce-end-date').value;
      if (virtual) c.link = $('#ce-link').value;
      else if (venueKey === 'other') { c.venue = $('#ce-address').value.trim(); c.city = c.venue.split(',').slice(-2).join(',').trim(); }
      else { c.venue = N.VENUES[venueKey].venue; c.city = venueKey; }
      if (!c.trainer) c.openSince = N.TODAY_ISO;
      return c;
    }
    function save(status) {
      const c = validate(); if (!c) return;
      c.id = store.next('C-'); c.status = status;
      store.update(s => { s.published.push(c); });
      if (status === 'Draft') { N.toast('Draft saved. It is not visible to customers.'); return; }
      $('#editor-form').hidden = true;
      const ok = $('#ce-success'); ok.hidden = false;
      $('#ce-success-text').textContent = COURSES[c.course].title + ' on ' + N.fmtDate(c.date) + ' (' + c.type + ') is now live in the public catalogue. ' +
        (c.trainer ? TRAINERS[c.trainer].name + ' is assigned.' : 'It is open for trainers to claim.');
      $('#ce-view-public').href = 'course-detail.html?course=' + c.course + '&class=' + c.id;
      N.refreshLinks(); ok.focus();
    }
    $('#ce-draft').addEventListener('click', () => save('Draft'));
    $('#editor-form').addEventListener('submit', e => { e.preventDefault(); save('Published'); });
    $('#ce-preview').addEventListener('click', e => {
      const c = validate(); if (!c) return;
      const course = COURSES[c.course];
      c.left = c.seats; c.bookedTotal = 0; c.id = 'preview';
      $('#preview-body').innerHTML = '<div class="card">' + N.courseMedia(course, 'card__media') + '<div class="card__body">' +
        '<div class="chip-row">' + N.chip('neutral', N.typeIcon(c.type), c.type) + N.statusChip('Available') + '</div><h3>' + esc(course.title) + '</h3><ul class="meta">' +
        '<li>' + icon('calendar') + '<span>' + esc(N.when(c)) + '</span></li><li>' + icon(N.typeIcon(c.type)) + '<span>' + esc(N.where(c)) + '</span></li>' +
        '<li>' + icon('users') + '<span>' + c.seats + ' of ' + c.seats + ' seats left</span></li></ul><p class="price" data-sample>' + money(c.price) + '<span class="price__label">per place · sample price</span></p></div></div>';
      N.openDialog($('#preview-dialog'), e.currentTarget);
    });
    courseInfo(); typeSync(); roleDefaults();
  }

  // ---------- Bookings & orders ----------
  function initBookings() {
    const classSel = $('#b-class');
    classSel.innerHTML = '<option value="">All classes</option>' + N.classes().filter(c => !c.private).sort((a, b) => a.date.localeCompare(b.date))
      .map(c => '<option value="' + c.id + '">' + esc(COURSES[c.course].title) + ' – ' + esc(N.fmtShort(c.date)) + '</option>').join('');
    if (params.get('class')) classSel.value = params.get('class');
    const tabs = $$('[role="tab"]');
    const choose = name => tabs.forEach(t => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
    tabs.forEach(t => t.addEventListener('click', () => choose(t.dataset.tab)));
    function render() {
      const q = $('#b-q').value.trim().toLowerCase(), cf = classSel.value, sf = $('#b-status').value;
      const rows = N.bookings().map(b => Object.assign({ status: N.bookingStatus(b), c: N.cls(b.classId) }, b))
        .filter(b => (!cf || b.classId === cf) && (!sf || b.status === sf) &&
          (!q || [b.id, b.learner, b.email, b.buyer, b.org, COURSES[b.course].title].join(' ').toLowerCase().indexOf(q) > -1))
        .sort((a, b) => a.c.date.localeCompare(b.c.date));
      $('#b-count').textContent = rows.length + (rows.length === 1 ? ' booking' : ' bookings');
      $('#booking-rows').innerHTML = rows.length ? rows.map(b => '<tr><td>' + esc(b.id) + '</td><td>' + esc(b.learner || 'Not assigned yet') + '<br><span class="hint">' + esc(b.email || '') + '</span></td>' +
        '<td>' + esc(COURSES[b.course].title) + '<br><span class="hint">' + esc(N.dateLabel(b.c)) + ' · ' + esc(b.c.type) + '</span></td><td>' + esc(b.buyer) + (b.org ? '<br><span class="hint">' + esc(b.org) + '</span>' : '') + '</td>' +
        '<td>' + N.statusChip(b.status) + '</td><td>' + (b.status === 'Confirmed' ? '<button type="button" class="btn btn--outline btn--sm" data-cancel="' + b.id + '">Cancel Booking / Remove Attendee<span class="sr-only"> ' + esc(b.id) + '</span></button>' : '–') + '</td></tr>').join('')
        : '<tr><td colspan="6"><div class="empty-state">' + icon('search') + '<h3>No bookings match</h3><p>Change the filters or search term.</p><button type="button" class="btn btn--secondary" id="b-clear">Clear filters</button></div></td></tr>';
      const ords = N.orders().sort((a, b) => b.date.localeCompare(a.date));
      $('#order-rows').innerHTML = ords.map(o => '<tr><td>' + esc(o.id) + '</td><td>' + N.fmtShort(o.date) + '</td><td>' + esc(o.buyer) + (o.org ? '<br><span class="hint">' + esc(o.org) + '</span>' : '') + '</td>' +
        '<td>' + esc(COURSES[o.course].title) + '</td><td>' + (o.kind === 'self' ? 'Self-paced' : esc(N.cls(o.classId).type)) + '</td><td>' + o.qty + '</td><td data-sample>' + money(o.qty * o.unit) + '</td>' +
        '<td>' + N.statusChip(o.payment) + '</td><td>' + (o.kind === 'self' ? '<a href="admin-keys.html?order=' + o.id + '">' + o.keys.length + ' keys</a>' : '–') + '</td></tr>').join('');
      N.refreshLinks();
    }
    ['input', 'change'].forEach(ev => $('#b-filters').addEventListener(ev, render));
    $('#b-filters').addEventListener('submit', e => e.preventDefault());
    document.addEventListener('click', e => {
      if (e.target.id === 'b-clear') { $('#b-q').value = ''; classSel.value = ''; $('#b-status').value = ''; render(); }
      const b = e.target.closest('[data-cancel]'); if (!b) return;
      const bk = N.bookings().find(x => x.id === b.dataset.cancel), c = N.cls(bk.classId);
      const dlg = $('#cancel-dialog'); dlg._id = bk.id;
      $('#cb-context').innerHTML = '<strong>' + esc(bk.learner || 'Unassigned place') + '</strong> · ' + esc(bk.id) + '<br>' + esc(COURSES[bk.course].title) + ', ' + esc(N.when(c));
      $('#cb-reason').value = ''; N.fieldError($('#cb-reason'), '');
      N.openDialog(dlg, b);
    });
    $('#cancel-form').addEventListener('submit', e => {
      e.preventDefault();
      if (!N.fieldError($('#cb-reason'), $('#cb-reason').value ? '' : 'Choose a reason.')) return;
      const dlg = $('#cancel-dialog');
      store.update(s => { s.cancelledBookings.push(dlg._id); });
      dlg._opener = $('#page-h'); dlg.close();
      render();
      N.toast('Booking ' + dlg._id + ' cancelled. The seat is released' + ($('#cb-notify').checked ? ' and the learner and purchaser are notified.' : '.'));
    });
    $('#export').addEventListener('click', () => N.download('na-bookings.csv', 'Booking ID,Learner,Email,Course,Class,Purchaser,Status\n' +
      N.bookings().map(b => [b.id, b.learner || '', b.email, COURSES[b.course].title, b.classId, b.buyer, N.bookingStatus(b)].join(',')).join('\n'), 'text/csv'));
    choose(params.get('tab') === 'orders' ? 'orders' : 'bookings');
    render();
  }

  // ---------- Activation keys ----------
  function initKeys() {
    const FILTERS = { all: 'All', Unused: 'Unused', Used: 'Used', expiring: 'Expiring in 30 days', Expired: 'Expired', Deactivated: 'Deactivated' };
    let filter = { expired: 'Expired', expiring: 'expiring', unused: 'Unused', used: 'Used' }[params.get('filter')] || 'all';
    const courseSel = $('#k-course');
    courseSel.innerHTML = '<option value="">All self-paced courses</option>' + Object.keys(COURSES).filter(k => COURSES[k].format === 'self').map(k => '<option value="' + k + '">' + esc(COURSES[k].title) + '</option>').join('');
    if (COURSES[params.get('course')]) courseSel.value = params.get('course');
    if (params.get('order')) $('#k-q').value = params.get('order');
    const match = (k, f) => f === 'all' || (f === 'expiring' ? k.expiringSoon : k.status === f);
    function render() {
      const ks = N.keys();
      const q = $('#k-q').value.trim().toLowerCase(), cf = courseSel.value;
      const base = ks.filter(k => (!cf || k.course === cf) && (!q || [k.key, k.order, k.buyer, k.org, k.by].join(' ').toLowerCase().indexOf(q) > -1));
      $('#k-filters').innerHTML = Object.keys(FILTERS).map(f => '<button type="button" data-kf="' + f + '" aria-pressed="' + (f === filter) + '">' + FILTERS[f] + ' (' + base.filter(k => match(k, f)).length + ')</button>').join('');
      const rows = base.filter(k => match(k, filter)).sort((a, b) => (a.expires || '9999').localeCompare(b.expires || '9999'));
      const expiredCount = ks.filter(k => k.status === 'Expired').length;
      $('#expired-alert').hidden = !expiredCount;
      $('#expired-count').textContent = expiredCount;
      $('#k-count').textContent = rows.length + (rows.length === 1 ? ' key' : ' keys');
      $('#key-rows').innerHTML = rows.length ? rows.map(k => {
        const d = k.expires ? N.daysFromToday(k.expires) : null;
        return '<tr><td>' + (k.status === 'Deactivated' ? '' : '<input type="checkbox" class="k-sel" value="' + k.key + '" aria-label="Select key ' + k.key + '">') + '</td>' +
          '<td><span class="key-code">' + esc(k.key) + '</span></td><td>' + esc(COURSES[k.course].title) + '</td><td>' + esc(k.order) + '<br><span class="hint">' + esc(k.org || k.buyer) + '</span></td>' +
          '<td>' + esc(k.by || '–') + '</td><td>' + (k.activatedOn ? N.fmtShort(k.activatedOn) : '–') + '</td>' +
          '<td>' + (k.expires ? N.fmtShort(k.expires) + (k.status === 'Used' && k.expiringSoon ? '<br><span class="hint">in ' + d + ' days</span>' : '') : '–') + '</td>' +
          '<td><span class="chip-row">' + N.statusChip(k.status) + (k.expiringSoon ? N.chip('warning', 'clock', 'Expiring soon') : '') + '</span></td></tr>';
      }).join('') : '<tr><td colspan="8"><div class="empty-state">' + icon('key') + '<h3>No keys in this view</h3><p>' + (filter === 'Expired' ? 'There are no expired keys that need deactivating.' : 'Try another filter or search term.') + '</p></div></td></tr>';
      $('#sel-all').checked = false;
      selection();
    }
    function selection() {
      const n = $$('.k-sel:checked').length;
      $('#sel-count').textContent = n + ' selected';
      const b = $('#deactivate'); b.disabled = !n; b.setAttribute('aria-disabled', String(!n));
    }
    $('#k-filters').addEventListener('click', e => { const b = e.target.closest('[data-kf]'); if (b) { filter = b.dataset.kf; render(); } });
    $('#show-expired').addEventListener('click', () => { filter = 'Expired'; render(); $('#key-table').focus(); });
    $('#k-q').addEventListener('input', render);
    courseSel.addEventListener('change', render);
    $('#key-rows').addEventListener('change', selection);
    $('#sel-all').addEventListener('change', e => { $$('.k-sel').forEach(c => { c.checked = e.target.checked; }); selection(); });
    $('#deactivate').addEventListener('click', e => {
      const sel = $$('.k-sel:checked').map(c => c.value);
      const ks = N.keys().filter(k => sel.indexOf(k.key) > -1);
      const active = ks.filter(k => k.status === 'Used').length, unused = ks.filter(k => k.status === 'Unused').length;
      $('#dk-h').textContent = 'Deactivate ' + sel.length + ' activation key' + (sel.length > 1 ? 's' : '') + '?';
      $('#dk-impact').innerHTML = '<li>' + ks.filter(k => k.status === 'Expired').length + ' expired' + (active ? ', ' + active + ' still within their access year' : '') + (unused ? ', ' + unused + ' unused' : '') + '.</li>' +
        '<li>Learners using these keys lose access to the course in Absorb LMS.</li><li>Unused keys can no longer be redeemed.</li><li>Purchasers will see these keys as Used.</li>';
      $('#dk-warning').hidden = !active;
      $('#dk-reason').value = sel.length && ks.every(k => k.status === 'Expired') ? 'Access period ended' : '';
      N.fieldError($('#dk-reason'), '');
      N.openDialog($('#deactivate-dialog'), e.currentTarget);
    });
    $('#deactivate-form').addEventListener('submit', e => {
      e.preventDefault();
      if (!N.fieldError($('#dk-reason'), $('#dk-reason').value ? '' : 'Choose a reason.')) return;
      const sel = $$('.k-sel:checked').map(c => c.value);
      store.update(s => { sel.forEach(k => { s.deactivated[k] = N.TODAY_ISO; }); });
      const dlg = $('#deactivate-dialog'); dlg._opener = $('#page-h'); dlg.close();
      render();
      N.toast(sel.length + ' key' + (sel.length > 1 ? 's' : '') + ' deactivated. Access in Absorb LMS is removed.');
    });
    render();
  }

  // ---------- Notification settings ----------
  function initNotifications() {
    const rows = [];
    upcoming().filter(c => c.status !== 'Draft').forEach(c => {
      [['2 weeks before', -14], ['1 week before', -7], ['24 hours before', -1]].forEach(r => {
        const d = N.addDays(c.date, r[1]);
        rows.push({ c, label: r[0], d, sent: N.daysFromToday(d) < 0 });
      });
    });
    rows.sort((a, b) => a.d.localeCompare(b.d));
    const next = rows.filter(r => !r.sent).slice(0, 8);
    $('#next-rows').innerHTML = next.map(r => '<tr><td>' + N.fmtShort(r.d) + '</td><td>' + esc(r.label) + '</td><td>' + esc(COURSES[r.c.course].title) + '<br><span class="hint">' + esc(N.when(r.c)) + '</span></td>' +
      '<td>' + (r.c.bookedTotal + (r.c.trainer ? 1 : 0)) + '</td><td>' + N.chip('neutral', 'clock', 'Scheduled') + '</td></tr>').join('');
    $('#notif-form').addEventListener('submit', e => { e.preventDefault(); N.toast('Notification settings saved.'); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    N.renderChrome();
    const init = { 'trainer-dashboard': initTrainerDashboard, 'trainer-class': initTrainerClass, 'admin-dashboard': initAdminDashboard, 'admin-courses': initCourses,
      'admin-class-editor': initClassEditor, 'admin-bookings': initBookings, 'admin-keys': initKeys, 'admin-notifications': initNotifications }[N.page];
    if (init) init();
    document.addEventListener('proto:role', () => { N.renderChrome(); });
  });
})();
