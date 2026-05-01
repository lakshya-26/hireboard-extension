import { getApiBase, getApiToken } from './config.js';

async function request(path, { method = 'GET', body, query } = {}) {
  const base = await getApiBase();
  const token = await getApiToken();
  if (!token) {
    throw new Error('Not signed in. Open the HireBoard extension popup and paste a token.');
  }

  const url = new URL(base.replace(/\/$/, '') + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const message = json?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return json;
}

export const api = {
  fetchProfile: (domain) => request('/automation/prefill/profile', { query: { domain } }),
  saveFields: (fields) => request('/automation/prefill/profile', { method: 'POST', body: { fields } }),
  saveMappings: (mappings) =>
    request('/automation/prefill/mappings', { method: 'POST', body: { mappings } }),
};
