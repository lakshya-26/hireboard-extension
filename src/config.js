export const DEFAULT_API_BASE = 'http://localhost:3000/api/v1';

export const STORAGE_KEYS = {
  apiBase: 'hb_api_base',
  apiToken: 'hb_api_token',
  cachedProfile: 'hb_cached_profile',
  cachedMappings: 'hb_cached_mappings',
  lastSync: 'hb_last_sync',
};

export async function getApiBase() {
  const out = await chrome.storage.local.get(STORAGE_KEYS.apiBase);
  return out[STORAGE_KEYS.apiBase] || DEFAULT_API_BASE;
}

export async function getApiToken() {
  const out = await chrome.storage.local.get(STORAGE_KEYS.apiToken);
  return out[STORAGE_KEYS.apiToken] || '';
}

export async function setApiSettings({ apiBase, apiToken }) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.apiBase]: apiBase || DEFAULT_API_BASE,
    [STORAGE_KEYS.apiToken]: apiToken || '',
  });
}

export async function clearAuth() {
  await chrome.storage.local.remove([STORAGE_KEYS.apiToken, STORAGE_KEYS.cachedProfile, STORAGE_KEYS.cachedMappings]);
}
