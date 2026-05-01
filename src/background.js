import { api } from './api.js';
import { STORAGE_KEYS, getApiBase, getApiToken } from './config.js';

async function getCachedProfile() {
  const out = await chrome.storage.local.get(STORAGE_KEYS.cachedProfile);
  return out[STORAGE_KEYS.cachedProfile] || null;
}

async function refreshProfile(domain) {
  const data = await api.fetchProfile(domain);
  const payload = data?.data || { fields: [], mappings: [] };
  await chrome.storage.local.set({
    [STORAGE_KEYS.cachedProfile]: payload,
    [STORAGE_KEYS.lastSync]: Date.now(),
  });
  return payload;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'HB_GET_PROFILE') {
    void (async () => {
      try {
        const token = await getApiToken();
        if (!token) {
          sendResponse({ ok: false, error: 'Not signed in. Paste your token in the popup.' });
          return;
        }
        const data = await refreshProfile(message.domain || '');
        sendResponse({ ok: true, data });
      } catch (err) {
        const cached = await getCachedProfile();
        if (cached) {
          sendResponse({ ok: true, data: cached, cached: true, error: err?.message });
        } else {
          sendResponse({ ok: false, error: err?.message || 'Failed to fetch profile' });
        }
      }
    })();
    return true;
  }
  if (message?.type === 'HB_SAVE_FIELDS') {
    void (async () => {
      try {
        const result = await api.saveFields(message.fields || []);
        sendResponse({ ok: true, data: result?.data });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'Save failed' });
      }
    })();
    return true;
  }
  if (message?.type === 'HB_SAVE_MAPPINGS') {
    void (async () => {
      try {
        const result = await api.saveMappings(message.mappings || []);
        sendResponse({ ok: true, data: result?.data });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || 'Save failed' });
      }
    })();
    return true;
  }
  if (message?.type === 'HB_GET_SETTINGS') {
    void (async () => {
      const apiBase = await getApiBase();
      const token = await getApiToken();
      sendResponse({ ok: true, apiBase, hasToken: Boolean(token) });
    })();
    return true;
  }
  if (message?.type === 'HB_PING_SIGNATURES') {
    sendResponse({ ok: true });
    return true;
  }
  return false;
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('[hireboard] extension installed');
});
