(() => {
  'use strict';

  if (window.__hireboardLoaded) return;
  window.__hireboardLoaded = true;

  // ---- Field key catalog (kept in sync with src/fieldKeys.js) ------------------
  const FIELD_KEYS = [
    { key: 'fullName', label: 'Full name', valueType: 'text', match: ['fullname', 'full-name', 'full_name', 'your name', 'name', 'applicant name'], autocomplete: ['name'] },
    { key: 'firstName', label: 'First name', valueType: 'text', match: ['first name', 'firstname', 'first-name', 'given name', 'givenname'], autocomplete: ['given-name'] },
    { key: 'lastName', label: 'Last name', valueType: 'text', match: ['last name', 'lastname', 'last-name', 'family name', 'surname'], autocomplete: ['family-name'] },
    { key: 'email', label: 'Email', valueType: 'email', match: ['email', 'e-mail', 'email address'], autocomplete: ['email'] },
    { key: 'phone', label: 'Phone', valueType: 'tel', match: ['phone', 'mobile', 'contact number', 'telephone'], autocomplete: ['tel'] },
    { key: 'linkedinUrl', label: 'LinkedIn URL', valueType: 'url', match: ['linkedin'] },
    { key: 'githubUrl', label: 'GitHub URL', valueType: 'url', match: ['github'] },
    { key: 'portfolioUrl', label: 'Portfolio / Website', valueType: 'url', match: ['portfolio', 'website', 'personal site', 'blog'] },
    { key: 'currentCompany', label: 'Current company', valueType: 'text', match: ['current company', 'employer', 'company name', 'organization'], autocomplete: ['organization'] },
    { key: 'currentRole', label: 'Current role', valueType: 'text', match: ['current role', 'current title', 'job title', 'designation', 'position'], autocomplete: ['organization-title'] },
    { key: 'yearsOfExperience', label: 'Years of experience', valueType: 'number', match: ['years of experience', 'years experience', 'yoe', 'experience years'] },
    { key: 'location', label: 'Location', valueType: 'text', match: ['city', 'location', 'where do you live', 'address'], autocomplete: ['address-level2', 'street-address'] },
    { key: 'noticePeriod', label: 'Notice period', valueType: 'text', match: ['notice period', 'availability', 'when can you start'] },
    { key: 'salaryExpectation', label: 'Salary expectation', valueType: 'text', match: ['salary expectation', 'expected salary', 'compensation expectation'] },
    { key: 'workAuthorization', label: 'Work authorization', valueType: 'text', match: ['work authorization', 'authorized to work', 'right to work', 'sponsorship'] },
    { key: 'requireSponsorship', label: 'Require sponsorship', valueType: 'select', match: ['require sponsorship', 'visa sponsorship', 'sponsor'] },
    { key: 'willingToRelocate', label: 'Willing to relocate', valueType: 'select', match: ['willing to relocate', 'relocation'] },
    { key: 'gender', label: 'Gender', valueType: 'select', match: ['gender'] },
    { key: 'pronouns', label: 'Pronouns', valueType: 'text', match: ['pronouns', 'preferred pronouns'] },
    { key: 'ethnicity', label: 'Ethnicity / Race', valueType: 'select', match: ['ethnicity', 'race'] },
    { key: 'veteranStatus', label: 'Veteran status', valueType: 'select', match: ['veteran'] },
    { key: 'disabilityStatus', label: 'Disability status', valueType: 'select', match: ['disability', 'disabled'] },
  ];

  function detectKeyForSignature(signature) {
    const haystack = String(signature || '').toLowerCase();
    if (!haystack) return null;
    for (const def of FIELD_KEYS) {
      if (Array.isArray(def.autocomplete)) {
        for (const ac of def.autocomplete) {
          if (haystack.includes(`autocomplete:${ac}`)) return def.key;
        }
      }
    }
    for (const def of FIELD_KEYS) {
      for (const token of def.match) {
        if (haystack.includes(token)) return def.key;
      }
    }
    return null;
  }

  // ---- DOM helpers --------------------------------------------------------------
  const SELECTOR = 'input, textarea, select';
  const HIDDEN_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'file']);

  function nodeText(node) { return (node?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function inputType(input) {
    const tag = input.tagName.toLowerCase();
    if (tag === 'textarea') return 'textarea';
    if (tag === 'select') return 'select';
    return (input.getAttribute('type') || 'text').toLowerCase();
  }
  function getLabelText(input) {
    if (input.id) {
      const explicit = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
      if (explicit) {
        const t = nodeText(explicit);
        if (t) return t;
      }
    }
    const wrap = input.closest && input.closest('label');
    if (wrap) {
      const t = nodeText(wrap);
      if (t) return t;
    }
    const aria = input.getAttribute('aria-labelledby');
    if (aria) {
      const labelled = aria.split(/\s+/).map((id) => document.getElementById(id)).filter(Boolean).map(nodeText).join(' ');
      if (labelled) return labelled;
    }
    return '';
  }

  function buildSignature(input) {
    return [
      `tag:${input.tagName.toLowerCase()}`,
      `type:${inputType(input)}`,
      input.id ? `id:${input.id}` : '',
      input.name ? `name:${input.name}` : '',
      input.getAttribute('autocomplete') ? `autocomplete:${input.getAttribute('autocomplete')}` : '',
      input.placeholder ? `placeholder:${input.placeholder}` : '',
      `aria:${input.getAttribute('aria-label') || ''}`,
      `label:${getLabelText(input)}`,
    ].filter(Boolean).map((s) => s.toLowerCase()).join('|');
  }

  function isInteractiveInput(node) {
    if (!(node instanceof HTMLElement)) return false;
    if (!node.matches(SELECTOR)) return false;
    if (node instanceof HTMLInputElement) {
      if (HIDDEN_TYPES.has((node.type || '').toLowerCase())) return false;
    }
    if (node.disabled || node.readOnly) return false;
    if (node.closest('[aria-hidden="true"]')) return false;
    const style = node.ownerDocument?.defaultView?.getComputedStyle?.(node);
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
    return true;
  }

  function scanFields() {
    const inputs = Array.from(document.querySelectorAll(SELECTOR)).filter(isInteractiveInput);
    return inputs.map((input) => {
      const signature = buildSignature(input);
      return {
        element: input,
        signature,
        detectedKey: detectKeyForSignature(signature),
        type: inputType(input),
        label: getLabelText(input),
        name: input.getAttribute('name') || '',
        id: input.id || '',
      };
    });
  }

  // ---- Filling ------------------------------------------------------------------
  function setNativeValue(el, value) {
    const proto = Object.getPrototypeOf(el);
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    const tagSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter && setter !== tagSetter) setter.call(el, value);
    else if (tagSetter) tagSetter.call(el, value);
    else el.value = value;
  }
  function fireInputEvents(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }
  function fillField(element, value) {
    if (!element) return false;
    const tag = element.tagName.toLowerCase();
    try {
      if (tag === 'textarea' || tag === 'input') {
        const type = (element.type || '').toLowerCase();
        if (type === 'checkbox' || type === 'radio') {
          element.checked = ['1', 'true', 'yes', 'y', 'on'].includes(String(value).toLowerCase());
          fireInputEvents(element);
          return true;
        }
        setNativeValue(element, String(value ?? ''));
        fireInputEvents(element);
        return true;
      }
      if (tag === 'select') {
        const want = String(value ?? '').toLowerCase().trim();
        if (!want) return false;
        for (const option of element.options) {
          const v = option.value.toLowerCase();
          const t = option.text.toLowerCase();
          if (v === want || t === want || t.includes(want)) {
            element.value = option.value;
            fireInputEvents(element);
            return true;
          }
        }
      }
    } catch (err) {
      console.warn('[hireboard] fillField failed:', err);
    }
    return false;
  }

  // ---- Bridge to background -----------------------------------------------------
  function send(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (response) => resolve(response));
      } catch (err) {
        resolve({ ok: false, error: err?.message || String(err) });
      }
    });
  }

  // ---- Floating action button ---------------------------------------------------
  let fab = null;
  let toastNode = null;
  let lastUnknown = [];

  function showToast(text, ms = 3000) {
    if (toastNode) toastNode.remove();
    toastNode = document.createElement('div');
    toastNode.className = 'hb-toast';
    toastNode.textContent = text;
    document.body.appendChild(toastNode);
    setTimeout(() => { if (toastNode) { toastNode.remove(); toastNode = null; } }, ms);
  }

  function ensureFab() {
    if (fab) return fab;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = chrome.runtime.getURL('src/overlay.css');
    document.head.appendChild(link);

    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'hb-fab';
    fab.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
      </svg>
      <span>Fill with HireBoard</span>
    `;
    fab.addEventListener('click', () => runPrefill());
    document.body.appendChild(fab);
    return fab;
  }

  function shouldShowFab() {
    return scanFields().length >= 3;
  }

  async function runPrefill() {
    if (!fab) return;
    fab.disabled = true;
    try {
      const domain = location.hostname.replace(/^www\./, '').toLowerCase();
      const signatures = scanFields().map((f) => ({ signature: f.signature }));
      const response = await send({
        type: 'HB_GET_PROFILE',
        domain,
      });
      if (!response?.ok) {
        showToast(response?.error || 'Open the extension popup and paste your HireBoard token.');
        return;
      }
      const fields = response.data?.fields || [];
      const mappings = response.data?.mappings || [];
      const valuesByKey = Object.fromEntries(
        fields.filter((f) => f.enabled !== false).map((f) => [f.key, f.valueText]),
      );
      const overrideBySignature = Object.fromEntries(
        mappings.map((m) => [m.signature, m.targetKey]),
      );

      let filled = 0;
      const unknown = [];
      for (const item of scanFields()) {
        const overrideKey = overrideBySignature[item.signature];
        const key = overrideKey || item.detectedKey;
        if (!key) {
          unknown.push(item);
          continue;
        }
        const value = valuesByKey[key];
        if (value == null || value === '') continue;
        if (fillField(item.element, value)) filled += 1;
      }
      lastUnknown = unknown;
      void send({ type: 'HB_PING_SIGNATURES', count: signatures.length });
      if (filled === 0) {
        showToast(
          unknown.length > 0
            ? `No matches yet. ${unknown.length} unknown field(s) — open the popup to teach mappings.`
            : 'No saved values for these fields. Open the popup → Profile.',
        );
      } else {
        showToast(`Filled ${filled} field${filled === 1 ? '' : 's'}.`);
      }
    } catch (err) {
      showToast(err?.message || 'Fill failed');
    } finally {
      fab.disabled = false;
    }
  }

  function maybeShowFab() {
    if (!document.body) return;
    if (shouldShowFab()) {
      ensureFab();
    } else if (fab) {
      fab.remove();
      fab = null;
    }
  }

  const observer = new MutationObserver(() => { maybeShowFab(); });
  function bootstrap() {
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
      return;
    }
    maybeShowFab();
    observer.observe(document.body, { childList: true, subtree: true });
  }
  bootstrap();

  // ---- Messages from popup ------------------------------------------------------
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'HB_RUN_PREFILL') {
      void runPrefill().then(() => sendResponse({ ok: true }));
      return true;
    }
    if (msg?.type === 'HB_LIST_UNKNOWN') {
      sendResponse({
        ok: true,
        items: lastUnknown.map((u) => ({
          signature: u.signature,
          label: u.label,
          name: u.name,
          id: u.id,
          type: u.type,
        })),
      });
      return true;
    }
    if (msg?.type === 'HB_LIST_FIELDS') {
      const items = scanFields().map((f) => ({
        signature: f.signature,
        label: f.label,
        name: f.name,
        id: f.id,
        type: f.type,
        detectedKey: f.detectedKey,
      }));
      sendResponse({ ok: true, items });
      return true;
    }
    return false;
  });
})();
