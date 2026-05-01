import { DEFAULT_API_BASE, clearAuth, getApiBase, getApiToken, setApiSettings } from '../src/config.js';
import { FIELD_KEYS } from '../src/fieldKeys.js';
import { api } from '../src/api.js';

const $ = (id) => document.getElementById(id);

async function bootstrap() {
  $('api-base').value = (await getApiBase()) || DEFAULT_API_BASE;
  $('api-token').value = '';
  await loadProfile();
}

async function loadProfile() {
  const fieldsHost = $('fields');
  fieldsHost.innerHTML = '';
  let existing = {};
  try {
    const res = await api.fetchProfile();
    const fields = res?.data?.fields || [];
    existing = Object.fromEntries(fields.map((f) => [f.key, f]));
    $('fields-status').textContent = `${fields.length} saved field(s).`;
  } catch (err) {
    $('fields-status').textContent = err?.message || 'Sign in first to load profile.';
  }
  for (const def of FIELD_KEYS) {
    const row = document.createElement('div');
    row.className = 'field-row';
    const left = document.createElement('div');
    left.innerHTML = `<strong>${def.label}</strong><div class="field-meta">key: ${def.key}</div>`;
    const right = document.createElement('div');
    const input = document.createElement('input');
    input.type = def.valueType === 'select' ? 'text' : def.valueType;
    input.dataset.key = def.key;
    input.dataset.type = def.valueType;
    input.value = existing[def.key]?.valueText || '';
    input.placeholder = `Enter ${def.label.toLowerCase()}`;
    right.appendChild(input);
    row.appendChild(left);
    row.appendChild(right);
    fieldsHost.appendChild(row);
  }
}

$('save').addEventListener('click', async () => {
  const apiBase = $('api-base').value.trim() || DEFAULT_API_BASE;
  const apiToken = $('api-token').value.trim();
  if (!apiToken.startsWith('hb_ext_')) {
    $('status').textContent = 'Token must start with hb_ext_';
    return;
  }
  await setApiSettings({ apiBase, apiToken });
  $('status').textContent = 'Saved. Loading profile…';
  await loadProfile();
});

$('signout').addEventListener('click', async () => {
  await clearAuth();
  $('api-token').value = '';
  $('status').textContent = 'Signed out.';
});

$('save-fields').addEventListener('click', async () => {
  const inputs = Array.from(document.querySelectorAll('#fields input'));
  const fields = inputs
    .map((el) => ({
      key: el.dataset.key,
      valueText: el.value,
      valueType: el.dataset.type || 'text',
    }))
    .filter((f) => f.valueText !== '' || true);
  try {
    await api.saveFields(fields);
    $('fields-status').textContent = 'Profile saved.';
  } catch (err) {
    $('fields-status').textContent = err?.message || 'Save failed.';
  }
});

bootstrap();
