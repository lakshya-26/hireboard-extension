import { detectKeyForSignature } from './fieldKeys.js';

const HIDDEN_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'file']);
const SELECTOR = [
  'input',
  'textarea',
  'select',
].join(', ');

function nodeText(node) {
  return (node?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function getLabelText(input) {
  if (input.id) {
    const explicit = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
    if (explicit) {
      const t = nodeText(explicit);
      if (t) return t;
    }
  }
  const wrap = input.closest('label');
  if (wrap) {
    const t = nodeText(wrap);
    if (t) return t;
  }
  const aria = input.getAttribute('aria-labelledby');
  if (aria) {
    const labelled = aria
      .split(/\s+/)
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .map(nodeText)
      .join(' ');
    if (labelled) return labelled;
  }
  return '';
}

function inputType(input) {
  const tag = input.tagName.toLowerCase();
  if (tag === 'textarea') return 'textarea';
  if (tag === 'select') return 'select';
  const t = (input.getAttribute('type') || 'text').toLowerCase();
  return t;
}

function buildSignature(input) {
  const parts = [
    `tag:${input.tagName.toLowerCase()}`,
    `type:${inputType(input)}`,
    input.id ? `id:${input.id}` : '',
    input.name ? `name:${input.name}` : '',
    input.getAttribute('autocomplete')
      ? `autocomplete:${input.getAttribute('autocomplete')}`
      : '',
    input.placeholder ? `placeholder:${input.placeholder}` : '',
    `aria:${input.getAttribute('aria-label') || ''}`,
    `label:${getLabelText(input)}`,
  ]
    .filter(Boolean)
    .map((s) => s.toLowerCase())
    .join('|');
  return parts;
}

function isInteractiveInput(node) {
  if (!(node instanceof HTMLElement)) return false;
  if (!node.matches(SELECTOR)) return false;
  if (node instanceof HTMLInputElement) {
    if (HIDDEN_TYPES.has((node.type || '').toLowerCase())) return false;
  }
  if (node.disabled || node.readOnly) return false;
  if (node.closest('[aria-hidden="true"]')) return false;
  const style = node.ownerDocument.defaultView?.getComputedStyle(node);
  if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
  return true;
}

/**
 * Scans the page for visible form fields, returning detection candidates.
 * Each candidate carries a normalized `signature` (used for per-domain mapping).
 */
export function scanFields(rootDoc = document) {
  const inputs = Array.from(rootDoc.querySelectorAll(SELECTOR)).filter(isInteractiveInput);
  return inputs.map((input) => {
    const signature = buildSignature(input);
    const detected = detectKeyForSignature(signature);
    return {
      element: input,
      signature,
      detectedKey: detected,
      type: inputType(input),
      label: getLabelText(input),
      name: input.getAttribute('name') || '',
      id: input.id || '',
    };
  });
}

export function getDomain() {
  try {
    return window.location.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}
