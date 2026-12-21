export function validateUrl(value) {
  if (!value || typeof value !== 'string' || !value.trim()) {
    return { valid: false, error: 'URL is required.' };
  }
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'URL must begin with http:// or https://.' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, error: 'Do not include credentials in the URL.' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, error: 'Please enter a valid URL (e.g., https://example.com).' };
  }
}

export function validateJsonString(text) {
  if (!text || !text.trim()) {
    return { valid: true, parsed: null };
  }
  try {
    const parsed = JSON.parse(text);
    return { valid: true, parsed };
  } catch (err) {
    return { valid: false, error: err.message || 'Invalid JSON syntax.' };
  }
}

export function generateId(prefix = 'ID') {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const time = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${time}${rand}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function formatDateShort(isoString) {
  if (!isoString) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}
