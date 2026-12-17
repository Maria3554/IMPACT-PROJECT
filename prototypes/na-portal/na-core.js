/* NA Training Booking Portal prototype – shared sample data, journey state and page chrome.
   All people, shops, prices and keys are fictional sample data (docs/domain/training-portal.md §9).
   No real bookings, payments, Absorb or Stripe calls are made. */
(function () {
  'use strict';
  const icon = window.icon;
  const body = document.body;
  const page = body.dataset.page;
  const params = new URLSearchParams(location.search);
  if (window.name === 'na-workspace' && window.parent !== window) {
    const styles = document.createElement('link');
    styles.rel = 'stylesheet'; styles.href = 'na-hub-embed.css?v=glass-2';
    document.head.appendChild(styles);
    const explanations = document.createElement('script');
    explanations.src = 'stakeholder-popups.js?v=dialog-fix-1';
    explanations.onerror = () => {
      const error = document.createElement('p');
      error.setAttribute('role', 'alert');
      error.textContent = 'Stakeholder explanations could not be loaded. Reload this screen to try again.';
      error.style.cssText = 'position:fixed;inset:1rem auto auto 1rem;z-index:10000;padding:1rem;background:white;border:2px solid black';
      body.appendChild(error);
    };
    document.head.appendChild(explanations);
  }
  const ASSETS = '../_assets/';
  const HUB_ASSETS = '../../delphi-training-hub-full-lms-prototype/assets/'; // Delphi Training Hub design package (logos, favicon, fonts)
  const TODAY_ISO = '2027-01-11'; // prototype "today"

  // ---------- Sample data ----------
  const PEOPLE = {
    admin: { name: 'Rachel Kim', email: 'rachel.kim@delphi-training.example' },
    trainer: { id: 'T-01', name: 'Marcus Bell', email: 'marcus.bell@delphi-training.example' },
    purchaser: { name: 'Taylor Brooks', email: 'taylor.brooks@lakeside-auto.example', org: 'Lakeside Auto Care', city: 'Columbus, OH',
      address: '725 Lakeside Ave, Columbus, OH 43215', phone: '(614) 555-0187' },
    learner: { name: 'Alex Rivera', email: 'alex.rivera@example.com' }
  };
  const TRAINERS = {
    'T-01': { name: 'Marcus Bell', email: 'marcus.bell@delphi-training.example', base: 'Auburn Hills, MI', tz: 'ET', bio: 'Diesel and fuel systems trainer with 15 years in heavy-duty and light-duty shops.', subjects: ['DCR', 'DPC', 'H2I'], deliveryTypes: ['In-person', 'Virtual'] },
    'T-02': { name: 'Dana Ortiz', email: 'dana.ortiz@delphi-training.example', base: 'Dallas, TX', tz: 'CT', bio: 'Gasoline and electrical systems specialist and experienced live online trainer.', subjects: ['DCR', 'GDI', 'SAR'], deliveryTypes: ['In-person', 'Virtual'] },
    'T-03': { name: 'Kenji Watanabe', email: 'kenji.watanabe@delphi-training.example', base: 'Sacramento, CA', tz: 'PT', bio: 'Rotating electrics and alternative fuels trainer.', subjects: ['SAR', 'H2I'], deliveryTypes: ['In-person'] }
  };
  const USERS = {
    'U-01': { name: PEOPLE.admin.name, email: PEOPLE.admin.email, role: 'admin', org: 'Delphi Training' },
    'U-02': { name: PEOPLE.trainer.name, email: PEOPLE.trainer.email, role: 'trainer', org: 'Delphi Training' },
    'U-03': { name: PEOPLE.purchaser.name, email: PEOPLE.purchaser.email, role: 'purchaser', org: PEOPLE.purchaser.org },
    'U-04': { name: PEOPLE.learner.name, email: PEOPLE.learner.email, role: 'learner', org: '' }
  };
  const VENUES = {
    'Auburn Hills, MI': { venue: 'Delphi Training Center, 2000 Sample Parkway, Auburn Hills, MI 48326', tz: 'ET' },
    'Dallas, TX': { venue: 'Training Center Dallas, 450 Example Blvd, Dallas, TX 75201', tz: 'CT' },
    'Sacramento, CA': { venue: 'Training Center Sacramento, 88 Demo Way, Sacramento, CA 95814', tz: 'PT' }
  };
  const TZ = { ET: 'America/New_York', CT: 'America/Chicago', MT: 'America/Denver', PT: 'America/Los_Angeles' };
  const TZ_NAMES = { ET: 'Eastern Time (ET)', CT: 'Central Time (CT)', MT: 'Mountain Time (MT)', PT: 'Pacific Time (PT)' };

  // Sample instructor-led courses are managed in the portal; self-paced courses are imported from Absorb.
  const COURSES = {
    DCR: { code: 'TRN-DCR-101', absorbId: 'ABS-10421', title: 'Diesel Common Rail Injector Diagnosis', format: 'instructor', duration: '1 day', price: 450,
      img: 'Photo: real mechanic testing a common rail injector in their shop, natural and unstaged',
      photo: { src: 'people/people-p06-26.jpg', pos: '70% 30%', alt: 'Smiling technician in a grey hoodie and work gloves holding a Delphi part in a bright workshop' },
      summary: 'Find and fix common rail injector faults with test-bench measurements and on-vehicle checks.',
      learn: ['Read and interpret injector return-flow and leak-off tests', 'Confirm a faulty injector with test-bench measurements', 'Find wiring and connector faults before replacing parts', 'Code and calibrate replacement injectors correctly'],
      who: 'Shop technicians who already service diesel vehicles.', prereq: 'Basic diesel engine knowledge.' },
    GDI: { code: 'TRN-GDI-110', absorbId: 'ABS-10433', title: 'Gasoline Direct Injection Fundamentals', format: 'instructor', duration: '3 hours', price: 195,
      img: 'Product photo: Delphi gasoline direct injector on white with a subtle drop shadow',
      photo: { src: 'products/products-p46-463.jpg', pos: '50% 60%', alt: 'Delphi gasoline direct injector on a white background' },
      summary: 'Understand how GDI systems work and how to approach the most common faults.',
      learn: ['How high-pressure GDI systems are built', 'Typical failure patterns and their symptoms', 'Safe pressure release and handling', 'When to test and when to replace'],
      who: 'Technicians new to gasoline direct injection.', prereq: 'None.' },
    SAR: { code: 'TRN-SAR-120', absorbId: 'ABS-10447', title: 'Starter & Alternator Testing and Repair', format: 'instructor', duration: '1 day', price: 425,
      img: 'Photo: mechanic testing an alternator in their shop, in flow and unstaged',
      photo: { src: 'people/people-p43-442.jpg', pos: '60% 30%', alt: 'Technician smiling beside a blue car with the hood open and test leads connected in the engine bay' },
      summary: 'Test, diagnose and repair starters and alternators with confidence.',
      learn: ['Charging and starting system tests', 'Bench testing starters and alternators', 'Common repair procedures', 'Avoiding repeat failures'],
      who: 'Shop and electrical technicians.', prereq: 'Basic vehicle electrics.' },
    DPC: { code: 'TRN-DPC-205', absorbId: 'ABS-10452', title: 'Diesel Pump Calibration Essentials', format: 'instructor', duration: '2 days', price: 820,
      img: 'Product hero photo: Delphi diesel pump on a premium dark background with dramatic lighting',
      photo: { src: 'people/people-p43-444.jpg', pos: '50% 30%', alt: 'Technician with a tablet and stylus in front of an open engine bay, ready to record test results' },
      summary: 'Calibrate diesel pumps to specification using a calibration bench.',
      learn: ['Pump types and calibration principles', 'Setting up the calibration bench', 'Reading and applying test plans', 'Documenting calibration results'],
      who: 'Experienced diesel technicians.', prereq: 'Diesel Common Rail Injector Diagnosis or similar experience.' },
    H2I: { code: 'TRN-H2I-150', absorbId: 'ABS-10460', title: 'Hydrogen ICE Fuel Systems – Introduction', format: 'instructor', duration: '2 hours', price: 129,
      img: 'Photo: vehicle in motion at an angle, shown in Delphi Blue',
      summary: 'An introduction to hydrogen internal combustion engine fuel systems.',
      learn: ['Why hydrogen ICE matters', 'Main fuel system components', 'Safety basics for hydrogen', 'What changes in the shop'],
      who: 'Anyone interested in future fuel systems.', prereq: 'None.' },
    FIB: { code: 'TRN-FIB-SP1', absorbId: 'ABS-20105', title: 'Fuel Injection Basics', format: 'self', duration: 'About 4 hours of video and quizzes', price: 79,
      img: 'Photo: young mechanic watching a training video on a tablet in the shop, natural and relatable',
      summary: 'Learn at your own pace how modern fuel injection systems work, with short videos and quizzes.',
      learn: ['Port and direct injection compared', 'Main sensors and actuators', 'Reading basic fuel trim data', 'Safe working practices'],
      who: 'New technicians and apprentices.', prereq: 'None.' },
    DAE: { code: 'TRN-DAE-SP2', absorbId: 'ABS-20118', title: 'Diesel Aftertreatment Essentials', format: 'self', duration: 'About 6 hours of video and quizzes', price: 99,
      img: 'Product photo: diesel particulate filter on white with a subtle drop shadow',
      photo: { src: 'products/products-p46-467.jpg', pos: '50% 55%', alt: 'Delphi exhaust oxygen sensor with cable and connector on a white background' },
      summary: 'Understand DPF, SCR and EGR systems and the faults you will see most often.',
      learn: ['DPF regeneration strategies', 'SCR and DEF dosing basics', 'EGR faults and symptoms', 'Using live data to confirm repairs'],
      who: 'Diesel technicians.', prereq: 'Basic diesel engine knowledge.' },
    EDB: { code: 'TRN-EDB-SP3', absorbId: 'ABS-20126', title: 'Electrical Diagnostics Basics', format: 'self', duration: 'About 5 hours of video and quizzes', price: 89,
      img: 'Photo: mechanic using a multimeter on a wiring harness in their shop',
      summary: 'Build a methodical approach to electrical faults with a multimeter and wiring diagrams.',
      learn: ['Voltage drop testing', 'Reading wiring diagrams', 'Finding opens and shorts', 'Testing relays and fuses'],
      who: 'All technicians.', prereq: 'None.' }
  };

  // Seed classes. "booked" already includes the seed orders below; journey orders are added on top.
  const at = city => ({ city: city, venue: VENUES[city].venue, tz: VENUES[city].tz });
  const SEED_CLASSES = [
    Object.assign({ id: 'C-1101', course: 'DCR', type: 'In-person', date: '2027-01-19', start: '8:00 AM', end: '4:00 PM', seats: 12, booked: 9, trainer: 'T-01', status: 'Published' }, at('Auburn Hills, MI')),
    { id: 'C-1102', course: 'DCR', type: 'Virtual', date: '2027-02-10', start: '10:00 AM', end: '3:00 PM', tz: 'ET', link: 'https://meet.example.com/delphi-dcr-1102', seats: 20, booked: 4, trainer: 'T-02', status: 'Published' },
    { id: 'C-2101', course: 'GDI', type: 'Virtual', date: '2027-01-21', start: '1:00 PM', end: '4:00 PM', tz: 'ET', link: 'https://meet.example.com/delphi-gdi-2101', seats: 30, booked: 12, trainer: 'T-02', status: 'Published' },
    Object.assign({ id: 'C-3101', course: 'SAR', type: 'In-person', date: '2027-01-27', start: '8:00 AM', end: '4:00 PM', seats: 10, booked: 10, trainer: 'T-02', status: 'Published' }, at('Dallas, TX')),
    Object.assign({ id: 'C-3102', course: 'SAR', type: 'In-person', date: '2027-02-24', start: '8:00 AM', end: '4:00 PM', seats: 10, booked: 2, trainer: null, openSince: '2027-01-04', status: 'Published' }, at('Sacramento, CA')),
    Object.assign({ id: 'C-4101', course: 'DPC', type: 'In-person', date: '2027-02-08', endDate: '2027-02-09', start: '8:00 AM', end: '4:00 PM', seats: 10, booked: 3, trainer: null, openSince: '2027-01-06', status: 'Published' }, at('Auburn Hills, MI')),
    { id: 'C-5101', course: 'H2I', type: 'Virtual', date: '2027-02-04', start: '11:00 AM', end: '1:00 PM', tz: 'ET', link: 'https://meet.example.com/delphi-h2i-5101', seats: 40, booked: 5, trainer: 'T-01', status: 'Published' },
    Object.assign({ id: 'C-3090', course: 'SAR', type: 'In-person', date: '2026-10-14', start: '8:00 AM', end: '4:00 PM', seats: 10, booked: 8, trainer: 'T-02', status: 'Completed' }, at('Dallas, TX'))
  ];

  const SEED_ORDERS = [
    { id: 'ORD-NA-0871', date: '2025-12-18', buyer: 'Pat Owens', org: 'Northgate Fleet Services', course: 'FIB', kind: 'self', qty: 5, unit: 79, payment: 'Successful',
      keys: [
        { key: 'FIB-9Z1C-EXPD', activatedOn: '2025-12-20', by: 'r.santos@northgate.example' },
        { key: 'FIB-4K8M-R2TA', activatedOn: '2026-01-02', by: 'd.cho@northgate.example' },
        { key: 'FIB-6P3D-Y8WE', activatedOn: '2026-01-30', by: 'l.grant@northgate.example' },
        { key: 'FIB-3X5Z-M9QH', activatedOn: '2025-12-19', by: 'k.ellis@northgate.example', deactivated: '2026-12-21' },
        { key: 'FIB-1Q7L-C5NX' }
      ] },
    { id: 'ORD-NA-0917', date: '2026-01-06', buyer: PEOPLE.purchaser.name, org: PEOPLE.purchaser.org, mine: true, course: 'DAE', kind: 'self', qty: 5, unit: 99, payment: 'Successful',
      keys: [
        { key: 'DAE-5C1V-L7QS', activatedOn: '2026-01-08', by: 'j.hale@lakeside-auto.example' },
        { key: 'DAE-2B8N-W4RT', activatedOn: '2026-01-12', by: 'c.morgan@lakeside-auto.example' },
        { key: 'DAE-8F6T-N2ZJ', activatedOn: '2026-03-02', by: 's.nguyen@lakeside-auto.example' },
        { key: 'DAE-7H3K-Q9MP' },
        { key: 'DAE-3R9W-H5UB' }
      ] },
    { id: 'ORD-NA-0995', date: '2026-02-01', buyer: 'Chris Lang', org: 'Summit Diesel Repair', course: 'EDB', kind: 'self', qty: 3, unit: 89, payment: 'Successful',
      keys: [
        { key: 'EDB-2W6H-K8RF', activatedOn: '2026-02-02', by: PEOPLE.learner.email },
        { key: 'EDB-7N4S-D1MG', activatedOn: '2026-06-15', by: 'm.ford@summitdiesel.example' },
        { key: 'EDB-5T9B-V3JC' }
      ] },
    { id: 'ORD-NA-0811', date: '2026-09-20', buyer: PEOPLE.learner.name, org: '', course: 'SAR', kind: 'class', classId: 'C-3090', qty: 1, unit: 425, payment: 'Successful', self: true,
      learners: [{ name: PEOPLE.learner.name, email: PEOPLE.learner.email }] },
    { id: 'ORD-NA-1088', date: '2026-12-14', buyer: PEOPLE.purchaser.name, org: PEOPLE.purchaser.org, mine: true, course: 'SAR', kind: 'class', classId: 'C-3101', qty: 3, unit: 425, payment: 'Successful',
      learners: [{ name: 'Jordan Hale', email: 'j.hale@lakeside-auto.example' }, { name: 'Casey Morgan', email: 'c.morgan@lakeside-auto.example' }, null] },
    { id: 'ORD-NA-1102', date: '2027-01-04', buyer: PEOPLE.learner.name, org: '', course: 'GDI', kind: 'class', classId: 'C-2101', qty: 1, unit: 195, payment: 'Successful', self: true,
      learners: [{ name: PEOPLE.learner.name, email: PEOPLE.learner.email }] },
    { id: 'ORD-NA-1110', date: '2027-01-07', buyer: 'Jamie Cole', org: 'Cole Brothers Garage', course: 'DCR', kind: 'class', classId: 'C-1101', qty: 2, unit: 450, payment: 'Successful',
      learners: [{ name: 'Jamie Cole', email: 'jamie@colebros.example' }, { name: 'Ray Cole', email: 'ray@colebros.example' }] },
    { id: 'ORD-NA-1113', date: '2027-01-09', buyer: 'Morgan Diaz', org: 'Ridgeway Fleet Services', course: 'H2I', kind: 'class', classId: 'C-5101', qty: 1, unit: 129, payment: 'Refunded',
      learners: [{ name: 'Morgan Diaz', email: 'm.diaz@ridgeway.example' }], cancelled: true }
  ];

  const SEED_REQUESTS = [
    { id: 'OSR-NA-0312', submitted: '2027-01-08', org: 'Ridgeway Fleet Services', contact: 'Morgan Diaz', email: 'm.diaz@ridgeway.example', phone: '(260) 555-0142',
      course: 'DCR', staff: 8, address: '1400 Fleet Way, Fort Wayne, IN 46802', city: 'Fort Wayne, IN', tz: 'ET', preferred: '2027-03-09',
      notes: 'Six heavy-duty bays. We can host the class in our break room.', status: 'Submitted' }
  ];

  const ATTENDEE_POOL = ['Jordan Hale', 'Casey Morgan', 'Sam Nguyen', 'Riley Carter', 'Drew Patel', 'Avery Johnson', 'Quinn Murphy', 'Jesse Romero',
    'Hayden Brooks', 'Reese Walker', 'Logan Price', 'Emerson Hall', 'Parker Young', 'Rowan Lee', 'Skyler Adams', 'Blake Turner', 'Dakota Green',
    'Finley Scott', 'Harper Lewis', 'Jamie Wright', 'Kendall Baker', 'Morgan Ellis', 'Peyton Reed', 'Sage Collins', 'Toby Grant', 'Val Moreno',
    'Wren Foster', 'Ari Hughes', 'Bo Simmons', 'Cory Bryant', 'Devon Ross', 'Eli Ward', 'Frankie Cruz', 'Gray Howard', 'Indy Perry', 'Jules Long',
    'Kai Russell', 'Lane Griffin', 'Micah Stone', 'Noel Bishop'];
  const SHOPS = ['Cole Brothers Garage', 'Summit Diesel Repair', 'Northgate Fleet Services', 'Riverbend Truck & Auto', 'Independent technician'];

  // ---------- Journey state (sessionStorage) ----------
  const KEY = 'na-proto-v1';
  const EMPTY = () => ({ signedIn: false, seq: 9000, courses: [], published: [], claims: {}, orders: [], activations: {}, deactivated: {},
    requests: [], requestUpdates: {}, cancelledBookings: [], trainerProfiles: {}, userProfiles: {} });
  const store = {
    get() { try { return Object.assign(EMPTY(), JSON.parse(sessionStorage.getItem(KEY) || '{}')); } catch (e) { return EMPTY(); } },
    set(s) { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable */ } },
    update(fn) { const s = store.get(); fn(s); store.set(s); return s; },
    next(prefix) { let n; store.update(s => { s.seq += 1; n = s.seq; }); return prefix + n; },
    reset() { try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };
  store.get().courses.forEach(course => { COURSES[course.id] = course; });
  Object.assign(TRAINERS, store.get().trainerProfiles);
  Object.assign(USERS, store.get().userProfiles);

  // ---------- Helpers ----------
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => 'USD ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const toDate = iso => new Date(iso + 'T12:00:00');
  const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fmtDate = iso => iso ? toDate(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const fmtShort = iso => iso ? toDate(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const addYear = iso => { const d = toDate(iso); d.setFullYear(d.getFullYear() + 1); return isoOf(d); };
  const addDays = (iso, n) => { const d = toDate(iso); d.setDate(d.getDate() + n); return isoOf(d); };
  const daysFromToday = iso => Math.round((toDate(iso) - toDate(TODAY_ISO)) / 86400000);
  const chip = (cls, ic, text) => '<span class="chip chip--' + cls + '">' + icon(ic) + esc(text) + '</span>';
  const refreshLinks = () => { if (window.PrototypeShell) window.PrototypeShell.refreshLinks(); };

  function dateLabel(c) {
    if (!c.endDate) return fmtDate(c.date);
    const a = toDate(c.date);
    return a.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' – ' + fmtDate(c.endDate);
  }
  const when = c => dateLabel(c) + ', ' + c.start + ' – ' + c.end + ' ' + c.tz;
  const where = c => c.type === 'Virtual' ? 'Live online (virtual)' : (c.onsite ? 'On-site at ' + c.org + ', ' + c.city : c.city);
  const typeIcon = t => t === 'Virtual' ? 'monitor' : t === 'Self-paced' ? 'play' : 'pin';
  const typeLabel = c => c.onsite ? 'In-person · On-site' : c.type;

  // ---------- Derived data ----------
  const isSeedOrder = id => SEED_ORDERS.some(o => o.id === id);
  function requests() {
    const s = store.get();
    return SEED_REQUESTS.concat(s.requests).map(r => Object.assign({}, r, s.requestUpdates[r.id] || {}));
  }
  function onsiteClasses() {
    return requests().filter(r => r.classId).map(r => ({
      id: r.classId, course: r.course, type: 'In-person', onsite: true, org: r.org, request: r.id, date: r.date, start: r.start || '8:00 AM', end: '4:00 PM',
      tz: r.tz || 'ET', city: r.city, venue: r.org + ', ' + r.address, seats: r.staff, booked: r.staff, trainer: r.trainer, status: 'Published', private: true
    }));
  }
  function orders() {
    const s = store.get();
    return SEED_ORDERS.concat(s.orders).map(o => Object.assign({}, o));
  }
  // One booking per learner place in a class order. Booking ID = order number with BK prefix + place number.
  function bookings() {
    const s = store.get();
    const list = [];
    orders().filter(o => o.kind === 'class').forEach(o => {
      for (let i = 0; i < o.qty; i++) {
        const l = (o.learners || [])[i];
        const id = o.id.replace('ORD', 'BK') + '-' + (i + 1);
        const cancelled = o.cancelled || s.cancelledBookings.indexOf(id) > -1;
        list.push({ id, order: o.id, classId: o.classId, course: o.course, learner: l ? l.name : null, email: l ? l.email : '', buyer: o.buyer,
          org: o.org, seedOrder: isSeedOrder(o.id), seedCancelled: !!o.cancelled, cancelled });
      }
    });
    return list;
  }
  function classes() {
    const s = store.get();
    const bks = bookings();
    const all = SEED_CLASSES.concat(s.published, onsiteClasses()).map(c => Object.assign({}, c));
    all.forEach(c => {
      if (c.trainer == null && s.claims[c.id]) c.trainer = s.claims[c.id];
      const mine = bks.filter(b => b.classId === c.id);
      const added = mine.filter(b => !b.seedOrder && !b.cancelled).length;
      const removed = mine.filter(b => b.seedOrder && !b.seedCancelled && b.cancelled).length;
      c.bookedTotal = c.private ? c.booked : Math.max(0, Math.min(c.seats, c.booked + added - removed));
      c.left = c.seats - c.bookedTotal;
      c.price = c.price || COURSES[c.course].price;
    });
    return all;
  }
  const cls = id => classes().find(c => c.id === id);
  function classStatus(c) {
    if (c.status === 'Draft' || c.status === 'Cancelled' || c.status === 'Completed') return c.status;
    if (c.left <= 0) return 'Full';
    if (c.left / c.seats <= 0.25) return 'Nearly Full';
    return 'Published';
  }
  function bookingStatus(b) {
    if (b.cancelled) return 'Cancelled';
    const c = cls(b.classId);
    if (c && (c.status === 'Completed' || daysFromToday(c.endDate || c.date) < 0)) return 'Completed';
    return 'Confirmed';
  }
  const STATUS_CHIP = {
    Published: ['success', 'checkCircle'], Available: ['success', 'checkCircle'], 'Nearly Full': ['warning', 'clock'], Full: ['error', 'xCircle'],
    Draft: ['neutral', 'edit'], Cancelled: ['error', 'xCircle'], Completed: ['neutral', 'check'],
    Confirmed: ['success', 'checkCircle'], Pending: ['warning', 'clock'], Transferred: ['neutral', 'swap'],
    Successful: ['success', 'checkCircle'], Failed: ['error', 'alert'], Refunded: ['neutral', 'receipt'], 'Partially Refunded': ['neutral', 'receipt'],
    Unused: ['neutral', 'key'], Used: ['success', 'checkCircle'], Expired: ['error', 'alert'], Deactivated: ['neutral', 'xCircle'],
    Submitted: ['warning', 'clock'], 'Trainer assigned': ['success', 'checkCircle'], Scheduled: ['success', 'calendar'], Declined: ['error', 'xCircle'],
    Active: ['success', 'checkCircle'], Assigned: ['success', 'user'], 'Open to claim': ['highlight', 'user'], 'Not assigned yet': ['neutral', 'user'],
    'Imported from Absorb': ['neutral', 'sync'], 'Created in portal': ['neutral', 'edit']
  };
  const statusChip = st => { const m = STATUS_CHIP[st] || ['neutral', 'info']; return chip(m[0], m[1], st); };
  // Customers see Available / Nearly Full / Full rather than the internal "Published"
  const availChip = c => { const st = classStatus(c); return statusChip(st === 'Published' ? 'Available' : st); };
  const seatsText = c => c.left <= 0 ? 'No seats left' : c.left + ' of ' + c.seats + ' seats left';
  const trainerName = c => c.trainer ? TRAINERS[c.trainer].name : 'Open to claim';

  function keys() {
    const s = store.get();
    const list = [];
    orders().filter(o => o.kind === 'self').forEach(o => o.keys.forEach(k => {
      const act = s.activations[k.key];
      const activatedOn = k.activatedOn || (act && act.activatedOn) || null;
      const by = k.by || (act && act.by) || '';
      const deactivated = k.deactivated || s.deactivated[k.key] || null;
      const expires = activatedOn ? addYear(activatedOn) : null;
      let status = 'Unused';
      if (deactivated) status = 'Deactivated';
      else if (activatedOn && daysFromToday(expires) <= 0) status = 'Expired';
      else if (activatedOn) status = 'Used';
      list.push({ key: k.key, order: o.id, course: o.course, buyer: o.buyer, org: o.org, mine: !!o.mine, activatedOn, by, expires, deactivated, status,
        expiringSoon: status === 'Used' && daysFromToday(expires) <= 30 });
    }));
    return list;
  }
  // Purchasers only see Used / Unused (NA-10)
  const purchaserKeyStatus = k => k.status === 'Unused' ? 'Unused' : 'Used';
  function generateKeys(course, n) {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const part = () => Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
    return Array.from({ length: n }, () => ({ key: course + '-' + part() + '-' + part() }));
  }

  function attendees(c) {
    const bks = bookings().filter(b => b.classId === c.id);
    const named = bks.filter(b => !b.cancelled).map(b => b.learner
      ? { name: b.learner, email: b.email, shop: b.org || 'Independent technician', booking: b.id }
      : { name: 'Not assigned yet', email: '', shop: b.org, booking: b.id, unassigned: true });
    const seedNamed = bks.filter(b => b.seedOrder && !b.seedCancelled).length;
    const anon = Math.max(0, c.booked - seedNamed);
    const seed = parseInt(c.id.replace(/\D/g, ''), 10) || 0;
    const list = [];
    for (let i = 0; i < anon; i++) {
      const name = ATTENDEE_POOL[(seed + i * 7) % ATTENDEE_POOL.length];
      list.push({ name, email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', shop: c.private ? c.org : SHOPS[(seed + i) % SHOPS.length],
        booking: 'BK-NA-' + (700 + ((seed + i * 13) % 280)) + '-1' });
    }
    return list.concat(named);
  }

  // ---------- UI helpers ----------
  // Course photo (brand-guideline image, cropped to 16:9) or the described placeholder when no image fits yet.
  function courseMedia(c, cls) {
    if (!c.photo) return '<div class="img-placeholder ' + cls + '" role="img" aria-label="Image placeholder: ' + esc(c.img) + '">' + esc(c.img) + '</div>';
    return '<img class="' + cls + ' course-photo" src="' + ASSETS + c.photo.src + '" alt="' + esc(c.photo.alt) + '" style="object-position: ' + c.photo.pos + '" loading="lazy" decoding="async">';
  }
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); body.appendChild(t); }
    t.innerHTML = icon('checkCircle') + '<span>' + esc(msg) + '</span>';
    clearTimeout(t._h); t._h = setTimeout(() => { t.innerHTML = ''; }, 6000);
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function to24(t) {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t); if (!m) return '0900';
    let h = parseInt(m[1], 10) % 12; if (/PM/i.test(m[3])) h += 12;
    return String(h).padStart(2, '0') + m[2];
  }
  function downloadIcs(c) {
    const course = COURSES[c.course];
    const d = (date, t) => date.replace(/-/g, '') + 'T' + to24(t) + '00';
    const loc = c.type === 'Virtual' ? 'Live online – joining link in your booking email' : c.venue;
    download(course.code + '-' + c.date + '.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Delphi NA Training Portal Prototype//EN', 'BEGIN:VEVENT',
      'UID:' + c.id + '@na-training-portal-prototype', 'DTSTART;TZID=' + TZ[c.tz] + ':' + d(c.date, c.start),
      'DTEND;TZID=' + TZ[c.tz] + ':' + d(c.endDate || c.date, c.end), 'SUMMARY:' + course.title, 'LOCATION:' + loc,
      'DESCRIPTION:Prototype sample booking – not a real event.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
    toast('Calendar file (.ics) downloaded. Open it to add the class to Apple Calendar.');
  }
  function calendarButtons(c) {
    return '<div class="row" role="group" aria-label="Add to calendar">' +
      '<button type="button" class="btn btn--outline btn--sm" data-cal="google" data-class="' + c.id + '">' + icon('calendar') + 'Add to Google Calendar</button>' +
      '<button type="button" class="btn btn--outline btn--sm" data-cal="apple" data-class="' + c.id + '">' + icon('download') + 'Add to Apple Calendar</button></div>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cal]'); if (!b) return;
    const c = cls(b.dataset.class); if (!c) return;
    if (b.dataset.cal === 'apple') downloadIcs(c);
    else toast('Prototype: Google Calendar would open with "' + COURSES[c.course].title + '" on ' + dateLabel(c) + ' pre-filled.');
  });
  function openDialog(dlg, opener) { dlg._opener = opener || document.activeElement; dlg.showModal(); }
  document.addEventListener('close', e => {
    const d = e.target; if (d.tagName === 'DIALOG' && d._opener && d._opener.focus) d._opener.focus();
  }, true);
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-close-dialog]'); if (c) c.closest('dialog').close();
    if (e.target.closest('[data-retry]') && window.PrototypeShell) window.PrototypeShell.setState('default');
    const t = e.target.closest('[data-ticker-toggle]');
    if (t) {
      const paused = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(paused));
      t.textContent = paused ? 'Play' : 'Pause';
      t.closest('.ticker').dataset.paused = String(paused);
    }
  });
  function fieldError(input, msg) {
    const id = input.id + '-err';
    let el = document.getElementById(id);
    if (!msg) { input.removeAttribute('aria-invalid'); if (el) el.remove(); return true; }
    input.setAttribute('aria-invalid', 'true');
    if (!el) { el = document.createElement('p'); el.id = id; el.className = 'field__error hint'; input.insertAdjacentElement('afterend', el); }
    el.innerHTML = icon('alert') + '<span>' + esc(msg) + '</span>';
    input.setAttribute('aria-describedby', id);
    return false;
  }

  // ---------- Header & footer ----------
  function renderChrome() {
    if (!document.querySelector('link[rel="icon"]')) {
      const fav = document.createElement('link'); fav.rel = 'icon'; fav.type = 'image/png'; fav.href = HUB_ASSETS + 'favicon.png';
      document.head.appendChild(fav);
    }
    const s = store.get();
    const staff = body.dataset.area === 'staff' || (page === 'walkthrough' && ['admin', 'trainer'].indexOf(body.dataset.role) > -1);
    const cur = pages => pages.indexOf(page) > -1 ? ' aria-current="page"' : '';
    let nav;
    if (staff) {
      nav = '<li data-visible-to="admin"><a href="admin-dashboard.html"' + cur(['admin-dashboard']) + '>Dashboard</a></li>' +
        '<li data-visible-to="admin"><a href="admin-courses.html"' + cur(['admin-courses']) + '>Courses</a></li>' +
        '<li data-visible-to="trainer"><a href="trainer-dashboard.html"' + cur(['trainer-dashboard', 'trainer-class']) + '>My classes</a></li>' +
        '<li><a href="admin-class-editor.html"' + cur(['admin-class-editor']) + '>Schedule a class</a></li>' +
        '<li data-visible-to="admin"><a href="admin-bookings.html"' + cur(['admin-bookings']) + '>Bookings &amp; orders</a></li>' +
        '<li data-visible-to="admin"><a href="admin-keys.html"' + cur(['admin-keys']) + '>Activation keys</a></li>' +
        '<li data-visible-to="admin"><a href="admin-notifications.html"' + cur(['admin-notifications']) + '>Notifications</a></li>' +
        '<li data-visible-to="admin"><a href="admin-trainers.html"' + cur(['admin-trainers']) + '>Trainers</a></li>' +
        '<li data-visible-to="admin"><a href="admin-users.html"' + cur(['admin-users']) + '>Users</a></li>' +
        '<li data-visible-to="admin"><a href="admin-reports.html"' + cur(['admin-reports']) + '>Reports</a></li>' +
        '<li><a href="stakeholder-walkthrough.html"' + cur(['walkthrough']) + '>Stakeholder walkthrough</a></li>';
    } else {
      nav = '<li><a href="index.html"' + cur(['index', 'course-detail', 'checkout', 'confirmation', 'sign-in']) + '>Courses</a></li>' +
        '<li data-visible-to="learner"><a href="my-training.html"' + cur(['my-training']) + '>My Training</a></li>' +
        '<li data-visible-to="learner"><a href="redeem-key.html"' + cur(['redeem-key']) + '>Redeem a key</a></li>' +
        '<li data-visible-to="purchaser"><a href="order-detail.html"' + cur(['order-detail']) + '>My orders</a></li>' +
        '<li data-visible-to="purchaser"><a href="onsite-request.html"' + cur(['onsite-request']) + '>On-site training</a></li>';
      nav += '<li><a href="stakeholder-walkthrough.html"' + cur(['walkthrough']) + '>Stakeholder walkthrough</a></li>';
    }
    const signedInPages = ['my-training', 'order-detail', 'redeem-key', 'checkout', 'confirmation'];
    const who = staff
      ? '<span data-visible-to="admin" data-sample>' + esc(PEOPLE.admin.name) + '</span><span data-visible-to="trainer" data-sample>' + esc(PEOPLE.trainer.name) + '</span>'
      : (s.signedIn || signedInPages.indexOf(page) > -1
        ? '<span data-visible-to="learner" data-sample>Signed in as ' + esc(PEOPLE.learner.name) + '</span><span data-visible-to="purchaser" data-sample>Signed in as ' + esc(PEOPLE.purchaser.name) + ' · ' + esc(PEOPLE.purchaser.org) + '</span>'
        : (page === 'sign-in' ? '' : '<a class="header-link" href="sign-in.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search) + '">' + icon('user') + 'Sign in</a>'));
    const home = staff ? (body.dataset.role === 'trainer' ? 'trainer-dashboard.html' : 'admin-dashboard.html') : 'index.html';
    const header = $('.site-header');
    if (header) header.innerHTML = '<div class="container">' +
      '<a class="brand-lockup" href="' + home + '" aria-label="Delphi Training North America – home"><span data-logo="header" data-logo-base="' + ASSETS + 'logos/"></span>' +
      '<span class="brand-lockup__label" aria-hidden="true">Training</span></a>' +
      '<nav class="site-nav site-nav--end" aria-label="Main"><ul>' + nav + '<li><a href="#help">Contact</a></li></ul></nav>' +
      '<div class="header-meta"><span class="role-badge">' + icon(staff ? 'grid' : 'user') + '<span data-role-label></span></span>' + who + '</div></div>';
    const footer = $('.site-footer');
    if (footer) {
      footer.classList.add('site-footer--bar');
      footer.innerHTML = '<div class="container footer-bar">' +
        '<a class="brand-lockup" href="' + home + '" aria-label="Delphi Training North America – home"><img class="footer-logo" src="' + HUB_ASSETS + 'delphi-logo-white.png" alt="Delphi">' +
        '<span class="brand-lockup__label" aria-hidden="true">Training</span></a>' +
        '<nav aria-label="Footer"><ul class="footer-links">' +
        '<li><a href="mailto:na-training@example.com">Support</a></li><li><a href="#">Privacy</a></li><li><a href="#">Terms</a></li></ul></nav>' +
        '<p class="footer-bar__tagline" data-brand-text-phinia="Everything in motion" data-brand-text-delphi="Everything in motion">Everything in motion</p></div>' +
        '<div class="container footer-note"><p id="help">Help &amp; contact: <a href="mailto:na-training@example.com">na-training@example.com</a> · ' +
        '<a href="tel:+18005550199">1-800-555-0199</a> (Mon–Fri, 8 AM – 5 PM ET)</p>' +
        '<p>Delphi Training – North America. Clickable prototype with fictional sample data. No real bookings, payments or LMS accounts.</p></div>';
    }
    if (window.PrototypeShell) window.PrototypeShell.refresh();
    // "Reset demo" in the review toolbar (review chrome only)
    const bar = $('.proto-toolbar');
    if (bar && !$('#na-reset', bar)) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'na-reset'; btn.textContent = 'Reset demo';
      btn.title = 'Clear bookings, orders, keys and classes created in this review session';
      btn.addEventListener('click', () => { store.reset(); location.reload(); });
      bar.appendChild(btn);
    }
  }

  window.NA = {
    TODAY_ISO, PEOPLE, TRAINERS, USERS, VENUES, TZ, TZ_NAMES, COURSES, params, page, store,
    $, $$, esc, money, fmtDate, fmtShort, addYear, addDays, daysFromToday, isoOf, toDate, chip, icon, when, where, dateLabel, typeIcon, typeLabel,
    requests, orders, bookings, bookingStatus, classes, cls, classStatus, statusChip, availChip, seatsText, trainerName,
    keys, purchaserKeyStatus, generateKeys, attendees,
    toast, download, downloadIcs, calendarButtons, openDialog, fieldError, refreshLinks, renderChrome, courseMedia
  };
})();
