(function () {
  'use strict';
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('stakeholder-popups.css', document.currentScript.src).href;
  document.head.appendChild(stylesheet);

  const explanations = [
    [/^sign in$/i, 'The prototype checks sample credentials and then demonstrates identity verification. No real account is accessed.'],
    [/verify and continue/i, 'A sample six-digit code completes the identity-verification demonstration. The actual method is to be confirmed.'],
    [/show|hide password/i, 'Changes whether the sample password is visible on this device.'],
    [/forgot password/i, 'This represents a password recovery journey. The real identity and recovery process is to be confirmed.'],
    [/create (an )?account/i, 'Account registration and identity verification are to be confirmed with stakeholders.'],
    [/company account|sso/i, 'Opens the selected persona in the demo. Company single sign-on is not connected and no authentication takes place.'],
    [/sign out/i, 'Ends the prototype review session on this device. Sample journey data remains until Reset demo is used.'],
    [/reset demo/i, 'Clears the sample bookings, keys, requests and classes created during this review.'],
    [/menu/i, 'Opens or closes the navigation for this screen.'],
    [/create.*course/i, 'Creates a sample instructor-led course in the portal. Confirm with stakeholders that only self-paced courses come from Absorb.'],
    [/add.*trainer|edit.*trainer/i, 'Adds or edits a sample trainer profile used when scheduling or assigning a class.'],
    [/add.*user|edit.*user/i, 'Adds or edits a sample user profile. This does not create an account or change real permissions.'],
    [/export.*report/i, 'Downloads the displayed class report as CSV using sample prototype data.'],
    [/schedule|create.*class/i, 'Opens the class scheduling workflow. A Training Administrator or Trainer can prepare instructor-led classes; approval rules are to be confirmed.'],
    [/publish/i, 'Publishes the sample class so it can appear in the catalogue. Trainer approval rules are to be confirmed.'],
    [/save draft/i, 'Saves the sample class as a draft without making it available for booking.'],
    [/preview/i, 'Shows a preview of the sample class before publication.'],
    [/claim/i, 'Demonstrates assigning an open class to a Trainer. Approval and conflict handling are to be confirmed.'],
    [/assign trainer/i, 'Assigns a trainer to the selected sample class or on-site request.'],
    [/deactivate/i, 'Demonstrates deactivating activation keys. The effect on Absorb access is to be confirmed.'],
    [/sync/i, 'Simulates syncing read-only self-paced course information from Absorb. The source split, integration and sync frequency are to be confirmed.'],
    [/send request/i, 'Submits a sample on-site training request for administrator review. No email is sent and no payment is taken.'],
    [/pay|purchase|buy access/i, 'Continues the sample purchase. Card payment and Stripe integration are simulated; no money is collected.'],
    [/activate|redeem/i, 'Demonstrates redeeming one self-paced activation key for one year of course access. No Absorb account is changed.'],
    [/cancel booking|remove attendee/i, 'Opens the sample cancellation process. Refund and cancellation policies remain to be confirmed.'],
    [/calendar/i, 'Demonstrates adding the selected class to a calendar using the sample class details.'],
    [/download|export|copy/i, 'Prepares or copies the currently displayed sample information. No real customer records are used.'],
    [/notification|reminder/i, 'Shows the proposed class reminder experience. Notification channels and content are to be confirmed.'],
    [/checkout|book|select class/i, 'Continues the booking journey using fictional course, learner and payment data.'],
    [/continue|next|review/i, 'Continues to the next step using the information entered in this prototype.'],
    [/back|previous/i, 'Returns to the preceding step or screen without submitting a new request.'],
    [/cancel|close/i, 'Closes or cancels this step without continuing the action.'],
    [/filter|clear|search|sort/i, 'Updates the sample results displayed on this screen.']
  ];

  function description(control, label) {
    if (control.dataset.explain) return control.dataset.explain;
    const match = explanations.find(item => item[0].test(label));
    return match ? match[1] : 'Demonstrates the "' + label + '" action using fictional prototype data. No production service is changed.';
  }
  function labelOf(control) {
    return (control.getAttribute('aria-label') || control.textContent || control.value || 'Continue').replace(/\s+/g, ' ').trim();
  }
  const selector = 'button, input[type="submit"], a.btn, a.button, a[data-explain]';
  const tooltip = document.createElement('div');
  tooltip.id = 'stakeholder-tooltip';
  tooltip.className = 'stakeholder-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  let active;
  let hideTimer;

  function hide() {
    clearTimeout(hideTimer);
    if (active) {
      const ids = (active.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== tooltip.id);
      if (ids.length) active.setAttribute('aria-describedby', ids.join(' '));
      else active.removeAttribute('aria-describedby');
    }
    active = null;
    tooltip.hidden = true;
  }
  function position() {
    if (!active || !active.isConnected) { hide(); return; }
    const dialog = tooltip.parentElement && tooltip.parentElement.matches('dialog[open]')
      ? tooltip.parentElement : null;
    const bounds = dialog ? dialog.getBoundingClientRect() : {
      left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight
    };
    const anchor = active.getBoundingClientRect();
    const box = tooltip.getBoundingClientRect();
    const left = Math.max(bounds.left + 8, Math.min(anchor.left, bounds.right - box.width - 8));
    const below = anchor.bottom + 8;
    const top = below + box.height <= bounds.bottom - 8
      ? below : Math.max(bounds.top + 8, anchor.top - box.height - 8);
    tooltip.style.position = dialog ? 'absolute' : 'fixed';
    tooltip.style.left = (left - bounds.left + (dialog ? dialog.scrollLeft : 0)) + 'px';
    tooltip.style.top = (top - bounds.top + (dialog ? dialog.scrollTop : 0)) + 'px';
  }
  function show(control) {
    if (!control || control.disabled) return;
    clearTimeout(hideTimer);
    if (active !== control) {
      hide();
      active = control;
      const ids = (control.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      if (!ids.includes(tooltip.id)) ids.push(tooltip.id);
      control.setAttribute('aria-describedby', ids.join(' '));
    }
    const label = labelOf(control);
    tooltip.textContent = description(control, label);
    (control.closest('dialog[open]') || document.body).appendChild(tooltip);
    tooltip.hidden = false;
    position();
  }
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (active && (active.matches(':hover') || active === document.activeElement || tooltip.matches(':hover'))) return;
      hide();
    }, 150);
  }
  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const control = event.target.closest(selector);
    if (control && !control.contains(event.relatedTarget)) show(control);
  });
  document.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    const control = event.target.closest(selector);
    if (control && control === active && !control.contains(event.relatedTarget)) scheduleHide();
  });
  tooltip.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  tooltip.addEventListener('pointerleave', scheduleHide);
  document.addEventListener('focusin', event => {
    const control = event.target.closest(selector);
    if (control) show(control);
  });
  document.addEventListener('focusout', event => {
    if (event.target === active) scheduleHide();
  });
  document.addEventListener('click', hide, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !tooltip.hidden) {
      event.preventDefault();
      event.stopPropagation();
      hide();
    }
  }, true);
  window.addEventListener('resize', () => { if (active) position(); });
  document.addEventListener('scroll', () => { if (active) position(); }, true);
})();
