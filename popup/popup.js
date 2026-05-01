import { DEFAULT_API_BASE, getApiBase, getApiToken, setApiSettings } from '../src/config.js';
import { FIELD_KEYS } from '../src/fieldKeys.js';

const $ = (id) => document.getElementById(id);

function showSection(id) {
  ['signin', 'connected', 'mapper'].forEach((s) => {
    $(s).classList.toggle('hidden', s !== id);
  });
}

function setStatus(text, kind = '') {
  const line = $('status-line');
  line.textContent = text;
  line.className = `hb-meta ${kind}`;
}

async function activeTabId() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.id || null;
}

async function sendToContent(message) {
  const tabId = await activeTabId();
  if (!tabId) throw new Error('No active tab');
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response);
    });
  });
}

async function bootstrap() {
  const apiBase = await getApiBase();
  const token = await getApiToken();
  $('api-base').value = apiBase || DEFAULT_API_BASE;
  $('api-token').value = '';

  if (!token) {
    showSection('signin');
    return;
  }

  showSection('connected');
  setStatus('Ready. Click Fill to auto-complete this form.');
}

$('save-creds').addEventListener('click', async () => {
  const apiBase = $('api-base').value.trim() || DEFAULT_API_BASE;
  const apiToken = $('api-token').value.trim();
  if (!apiToken.startsWith('hb_ext_')) {
    setStatus('Token must start with hb_ext_', 'hb-error');
    return;
  }
  await setApiSettings({ apiBase, apiToken });
  await bootstrap();
});

$('run-fill').addEventListener('click', async () => {
  $('run-fill').disabled = true;
  setStatus('Filling…');
  try {
    await sendToContent({ type: 'HB_RUN_PREFILL' });
    setStatus('Fill triggered. Check the page.', 'hb-success');
  } catch (err) {
    setStatus(err?.message || 'Could not message the page (refresh and try again).', 'hb-error');
  } finally {
    $('run-fill').disabled = false;
  }
});

$('open-mapper').addEventListener('click', async () => {
  setStatus('Loading fields…');
  try {
    const response = await sendToContent({ type: 'HB_LIST_FIELDS' });
    const items = (response?.items || []).filter((it) => !it.detectedKey);
    if (!items.length) {
      setStatus('Nothing to map — every field already has a known key.', 'hb-success');
      return;
    }
    renderMapper(items);
    showSection('mapper');
  } catch (err) {
    setStatus(err?.message || 'Could not read the page.', 'hb-error');
  }
});

$('back-from-mapper').addEventListener('click', () => showSection('connected'));

function renderMapper(items) {
  const list = $('mapper-list');
  list.innerHTML = '';
  for (const item of items) {
    const row = document.createElement('div');
    row.className = 'hb-mapper-row';
    const labelText = item.label || item.name || item.id || item.signature.slice(0, 60);
    const left = document.createElement('div');
    left.className = 'field-label';
    left.textContent = labelText;
    const right = document.createElement('select');
    right.dataset.signature = item.signature;
    right.dataset.label = labelText;
    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = '— skip —';
    right.appendChild(blank);
    for (const def of FIELD_KEYS) {
      const opt = document.createElement('option');
      opt.value = def.key;
      opt.textContent = def.label;
      right.appendChild(opt);
    }
    row.appendChild(left);
    row.appendChild(right);
    list.appendChild(row);
  }
}

$('save-mappings').addEventListener('click', async () => {
  const tab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  const url = new URL(tab?.url || 'http://x');
  const domain = (url.hostname || '').replace(/^www\./, '').toLowerCase();
  const selects = Array.from(document.querySelectorAll('#mapper-list select'));
  const mappings = selects
    .map((sel) => ({
      signature: sel.dataset.signature,
      targetKey: sel.value,
      rawLabel: sel.dataset.label,
      domain,
      confirmedByUser: true,
    }))
    .filter((m) => m.targetKey && m.signature && m.domain);
  if (!mappings.length) {
    setStatus('Nothing to save.', 'hb-error');
    return;
  }
  setStatus('Saving…');
  const response = await new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'HB_SAVE_MAPPINGS', mappings }, (r) => resolve(r));
  });
  if (response?.ok) {
    setStatus('Mappings saved. Click Fill again.', 'hb-success');
    showSection('connected');
  } else {
    setStatus(response?.error || 'Could not save', 'hb-error');
  }
});

$('link-options').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

bootstrap();
