/**
 * Sets a value on a form input the way React/Vue/Angular controlled inputs expect:
 * call the native setter, then dispatch input + change events.
 */
function setNativeValue(el, value) {
  const proto = Object.getPrototypeOf(el);
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  const tagSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (setter && setter !== tagSetter) {
    setter.call(el, value);
  } else if (tagSetter) {
    tagSetter.call(el, value);
  } else {
    el.value = value;
  }
}

function fireInputEvents(el) {
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function applyToInput(el, value) {
  setNativeValue(el, String(value ?? ''));
  fireInputEvents(el);
}

function applyToTextarea(el, value) {
  setNativeValue(el, String(value ?? ''));
  fireInputEvents(el);
}

function applyToSelect(el, value) {
  const want = String(value ?? '').toLowerCase().trim();
  if (!want) return false;

  for (const option of el.options) {
    if (
      option.value.toLowerCase() === want ||
      option.text.toLowerCase() === want ||
      option.text.toLowerCase().includes(want)
    ) {
      el.value = option.value;
      fireInputEvents(el);
      return true;
    }
  }
  return false;
}

function applyToCheckbox(el, value) {
  const truthy = ['1', 'true', 'yes', 'y', 'on'].includes(String(value).toLowerCase());
  el.checked = truthy;
  fireInputEvents(el);
}

/**
 * Applies a value to a single field element, returning true on success.
 */
export function fillField(element, value) {
  if (!element) return false;
  const tag = element.tagName.toLowerCase();
  try {
    if (tag === 'textarea') {
      applyToTextarea(element, value);
      return true;
    }
    if (tag === 'select') {
      return applyToSelect(element, value);
    }
    if (tag === 'input') {
      const type = (element.type || '').toLowerCase();
      if (type === 'checkbox' || type === 'radio') {
        applyToCheckbox(element, value);
        return true;
      }
      applyToInput(element, value);
      return true;
    }
  } catch (err) {
    console.warn('[hireboard] fillField failed:', err);
    return false;
  }
  return false;
}
