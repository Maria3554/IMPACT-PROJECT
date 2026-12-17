(function () {
  'use strict';
  const N = window.NA;
  const { $, esc, store, TRAINERS, USERS, COURSES } = N;
  const roles = { learner: 'Learner', purchaser: 'Purchaser', trainer: 'Trainer', admin: 'Training Administrator' };

  function initProfiles(isTrainer) {
    const records = isTrainer ? TRAINERS : USERS;
    const field = isTrainer ? 'trainerProfiles' : 'userProfiles';
    const label = isTrainer ? 'trainer' : 'user';
    const form = $('#profile-form');
    const dialog = $('#profile-dialog');
    let editing = null;
    const subjects = item => (item.subjects || []).filter(id => COURSES[id]).map(id => COURSES[id].title);
    if (isTrainer) {
      $('#subject-options').innerHTML = Object.keys(COURSES).filter(id => COURSES[id].format === 'instructor').map(id =>
        '<label class="check"><input type="checkbox" name="trainer-subject" value="' + esc(id) + '"> ' + esc(COURSES[id].title) + '</label>'
      ).join('');
    }

    function render() {
      const query = $('#profile-query').value.trim().toLowerCase();
      const ids = Object.keys(records).filter(id => {
        const item = records[id];
        return [item.name, item.email, isTrainer ? item.base : item.org, isTrainer ? subjects(item).join(' ') : '']
          .some(value => (value || '').toLowerCase().includes(query));
      }).sort((a, b) => records[a].name.localeCompare(records[b].name));
      $('#profile-count').textContent = ids.length + ' of ' + Object.keys(records).length + ' ' + label + ' profiles';
      $('#profile-rows').innerHTML = ids.length ? ids.map(id => {
        const item = records[id];
        const extra = isTrainer ? '<td>' + esc(item.base) + '</td><td>' + esc(item.tz) + '</td><td>' +
          esc(subjects(item).join(', ') || 'Not specified') + '</td><td>' + esc((item.deliveryTypes || []).join(', ') || 'Not specified') + '</td>'
          : '<td>' + esc(roles[item.role]) + '</td><td>' + esc(item.org || '–') + '</td>';
        return '<tr><td><strong>' + esc(item.name) + '</strong></td><td>' + esc(item.email) + '</td>' + extra +
          '<td><button type="button" class="btn btn--outline btn--sm" data-edit-profile="' + esc(id) + '">Edit<span class="sr-only"> ' + label + ' ' + esc(item.name) + '</span></button></td></tr>';
      }).join('') : '<tr><td colspan="' + (isTrainer ? 7 : 5) + '">No ' + label + ' profiles match your search.</td></tr>';
    }

    function open(id, opener) {
      editing = id;
      form.reset();
      form.querySelectorAll('[aria-invalid="true"]').forEach(input => N.fieldError(input, ''));
      $('#profile-error').hidden = true;
      $('#profile-title').textContent = (id ? 'Edit ' : 'Add ') + label;
      if (id) {
        const item = records[id];
        $('#profile-name').value = item.name;
        $('#profile-email').value = item.email;
        if (isTrainer) {
          $('#profile-base').value = item.base;
          $('#profile-tz').value = item.tz;
          $('#profile-bio').value = item.bio || '';
          form.querySelectorAll('[name="trainer-subject"]').forEach(input => { input.checked = (item.subjects || []).includes(input.value); });
          form.querySelectorAll('[name="trainer-delivery"]').forEach(input => { input.checked = (item.deliveryTypes || []).includes(input.value); });
        } else {
          $('#profile-role').value = item.role;
          $('#profile-org').value = item.org || '';
        }
      }
      N.openDialog(dialog, opener);
    }

    $('#profile-search').addEventListener('submit', event => event.preventDefault());
    $('#profile-query').addEventListener('input', render);
    $('#add-profile').addEventListener('click', event => open(null, event.currentTarget));
    $('#profile-rows').addEventListener('click', event => {
      const button = event.target.closest('[data-edit-profile]');
      if (button) open(button.dataset.editProfile, button);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const name = $('#profile-name').value.trim();
      const email = $('#profile-email').value.trim();
      const duplicate = Object.keys(records).some(id => id !== editing && records[id].email.toLowerCase() === email.toLowerCase());
      const checks = [
        N.fieldError($('#profile-name'), name ? '' : 'Enter a name.'),
        N.fieldError($('#profile-email'), !email || !$('#profile-email').validity.valid ? 'Enter a valid email address.' : duplicate ? 'This email is already in this directory.' : '')
      ];
      let item;
      if (isTrainer) {
        const base = $('#profile-base').value.trim();
        const tz = $('#profile-tz').value;
        const selectedSubjects = Array.from(form.querySelectorAll('[name="trainer-subject"]:checked'), input => input.value);
        const deliveryTypes = Array.from(form.querySelectorAll('[name="trainer-delivery"]:checked'), input => input.value);
        checks.push(N.fieldError($('#profile-base'), base ? '' : 'Enter a location.'));
        checks.push(N.fieldError($('#profile-tz'), N.TZ[tz] ? '' : 'Choose a time zone.'));
        checks.push(N.fieldError($('#trainer-subjects'), selectedSubjects.length ? '' : 'Choose at least one teaching subject.'));
        checks.push(N.fieldError($('#trainer-delivery'), deliveryTypes.length ? '' : 'Choose at least one delivery type.'));
        item = { name, email, base, tz, bio: $('#profile-bio').value.trim(), subjects: selectedSubjects, deliveryTypes };
      } else {
        const role = $('#profile-role').value;
        checks.push(N.fieldError($('#profile-role'), roles[role] ? '' : 'Choose a role.'));
        item = { name, email, role, org: $('#profile-org').value.trim() };
      }
      if (checks.includes(false)) { form.querySelector('[aria-invalid="true"]').focus(); return; }
      if (document.body.dataset.role !== 'admin') {
        $('#profile-error').textContent = 'Only the Training Administrator can update these sample profiles.';
        $('#profile-error').hidden = false;
        return;
      }
      let id = editing;
      try {
        const raw = sessionStorage.getItem('na-proto-v1');
        const state = Object.assign(store.get(), raw ? JSON.parse(raw) : {});
        if (!id) { state.seq += 1; id = (isTrainer ? 'T-' : 'U-') + state.seq; }
        state[field] = Object.assign({}, state[field], { [id]: item });
        sessionStorage.setItem('na-proto-v1', JSON.stringify(state));
      } catch (error) {
        console.error('Unable to save the sample profile.', error);
        $('#profile-error').textContent = 'The profile could not be saved in browser storage. Check browser storage and try again.';
        $('#profile-error').hidden = false;
        return;
      }
      records[id] = item;
      $('#profile-query').value = '';
      render();
      dialog._opener = $('#add-profile');
      dialog.close();
      N.toast(name + ' was saved in the sample ' + label + ' directory.');
    });
    render();
  }

  function initReports() {
    const filter = $('#report-type');
    function chart(title, unit, segments, pie = false) {
      const total = segments.reduce((sum, segment) => sum + segment.value, 0);
      const radius = pie ? 22 : 44;
      const strokeWidth = pie ? 44 : 14;
      let offset = 0;
      const arcs = total ? segments.map(segment => {
        const share = segment.value * 100 / total;
        const arc = '<circle cx="60" cy="60" r="' + radius + '" pathLength="100" fill="none" stroke="' + segment.color +
          '" stroke-width="' + strokeWidth + '" stroke-dasharray="' + share + ' ' + (100 - share) + '" stroke-dashoffset="' + (-offset) + '"></circle>';
        offset += share;
        return arc;
      }).join('') : '';
      const summary = segments.map(segment => segment.label + ': ' + segment.value).join(', ');
      return '<section class="panel stack report-chart"><h3 class="h3">' + esc(title) + '</h3><div class="report-chart__content">' +
        '<svg class="report-chart__donut" viewBox="0 0 120 120" role="img" aria-label="' + esc(title + '. ' + summary) + '">' +
        '<g transform="rotate(-90 60 60)"><circle cx="60" cy="60" r="' + radius + '" fill="none" stroke="#e5e9ef" stroke-width="' + strokeWidth + '"></circle>' + arcs + '</g>' +
        (pie ? '' : '<text x="60" y="58">' + total + '</text><text class="report-chart__unit" x="60" y="70">' + esc(unit) + '</text>') + '</svg>' +
        '<ul class="report-chart__legend">' + segments.map(segment => '<li><span class="report-chart__swatch" style="background:' + segment.color +
          '" aria-hidden="true"></span><span>' + esc(segment.label) + '</span><span class="report-chart__value">' + segment.value + '</span></li>').join('') +
        '</ul></div></section>';
    }
    function filteredClasses() {
      return N.classes().filter(c => !filter.value || c.type === filter.value).sort((a, b) => a.date.localeCompare(b.date));
    }
    function courseChart(classes) {
      const totals = new Map();
      classes.forEach(c => totals.set(c.course, (totals.get(c.course) || 0) + c.bookedTotal));
      const courses = Array.from(totals, ([id, value]) => ({ label: COURSES[id].title, value }))
        .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
      const max = Math.max(0, ...courses.map(course => course.value));
      return '<section class="panel stack report-chart"><h3 class="h3">Booked places by course</h3>' +
        '<p class="hint">A person booked into multiple classes may be counted more than once.</p>' +
        (courses.length ? '<ul class="report-bars" aria-label="Booked places by course">' + courses.map(course =>
          '<li><div class="report-bars__heading"><span>' + esc(course.label) + '</span><strong>' + course.value + ' booked</strong></div>' +
          '<div class="report-bars__track" aria-hidden="true"><span class="report-bars__fill" style="width:' +
          (max ? course.value * 100 / max : 0) + '%"></span></div></li>').join('') + '</ul>'
          : '<p>No classes match this delivery type.</p>') + '</section>';
    }
    function render() {
      const classes = filteredClasses();
      const booked = classes.reduce((sum, c) => sum + c.bookedTotal, 0);
      const capacity = classes.reduce((sum, c) => sum + c.seats, 0);
      $('#class-charts').innerHTML = chart('Class delivery', 'classes', [
        { label: 'In-person', value: classes.filter(c => c.type === 'In-person').length, color: '#005ed2' },
        { label: 'Virtual', value: classes.filter(c => c.type === 'Virtual').length, color: '#00a789' }
      ], true) + chart('Seat utilization', 'places', [
        { label: 'Booked', value: booked, color: '#005ed2' },
        { label: 'Available', value: capacity - booked, color: '#aebbc9' }
      ]) + chart('Booked places by delivery', 'booked places', [
        { label: 'In-person', value: classes.filter(c => c.type === 'In-person').reduce((sum, c) => sum + c.bookedTotal, 0), color: '#005ed2' },
        { label: 'Virtual', value: classes.filter(c => c.type === 'Virtual').reduce((sum, c) => sum + c.bookedTotal, 0), color: '#00a789' }
      ]);
      $('#course-chart').innerHTML = courseChart(classes);
      const keys = N.keys();
      $('#key-charts').innerHTML = chart('Activation key status', 'keys', [
        { label: 'Unused', value: keys.filter(key => key.status === 'Unused').length, color: '#005ed2' },
        { label: 'Used', value: keys.filter(key => key.status === 'Used').length, color: '#008a71' },
        { label: 'Expired', value: keys.filter(key => key.status === 'Expired').length, color: '#d46b08' },
        { label: 'Deactivated', value: keys.filter(key => key.status === 'Deactivated').length, color: '#8a3c75' }
      ]);
    }
    function csvCell(value) {
      let text = String(value == null ? '' : value);
      if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    }
    $('#export-report').addEventListener('click', () => {
      const rows = [['Class ID', 'Course', 'Date', 'Delivery', 'Trainer', 'Booked', 'Capacity', 'Status']];
      filteredClasses().forEach(c => rows.push([c.id, COURSES[c.course].title, c.date, N.typeLabel(c), N.trainerName(c), c.bookedTotal, c.seats, N.classStatus(c)]));
      N.download('na-class-report.csv', rows.map(row => row.map(csvCell).join(',')).join('\r\n'), 'text/csv');
    });
    filter.addEventListener('change', render);
    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    N.renderChrome();
    if (N.page === 'admin-trainers') initProfiles(true);
    if (N.page === 'admin-users') initProfiles(false);
    if (N.page === 'admin-reports') initReports();
    document.addEventListener('proto:role', N.renderChrome);
  });
})();
