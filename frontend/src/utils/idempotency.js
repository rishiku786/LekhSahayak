const generateOpaqueUuid = () => {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
};

export const computeSubmissionFingerprint = ({
  message = '',
  lat = null,
  lng = null,
  locationText = '',
  images = [],
}) => {
  const imageMeta = (images || []).map((file) => ({
    name: file?.name || '',
    size: file?.size || 0,
    lastModified: file?.lastModified || 0,
    type: file?.type || '',
  }));

  return JSON.stringify({
    message: typeof message === 'string' ? message.trim() : '',
    lat: lat !== null && lat !== undefined ? String(lat) : null,
    lng: lng !== null && lng !== undefined ? String(lng) : null,
    locationText: typeof locationText === 'string' ? locationText.trim() : '',
    images: imageMeta,
  });
};

export const createIdempotencyTracker = () => {
  let currentKey = null;
  let currentFingerprint = null;

  return {
    getKeyForPayload(payload) {
      const fingerprint = computeSubmissionFingerprint(payload);
      if (!currentKey || currentFingerprint !== fingerprint) {
        currentKey = generateOpaqueUuid();
        currentFingerprint = fingerprint;
      }
      return currentKey;
    },
    reset() {
      currentKey = null;
      currentFingerprint = null;
    },
    peek() {
      return { key: currentKey, fingerprint: currentFingerprint };
    },
  };
};

export const getGuestSubmissionContext = () => {
  const storageKey = 'lekhsahayak-guest-ctx';
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      let existing = window.sessionStorage.getItem(storageKey);
      if (!existing) {
        existing = generateOpaqueUuid();
        window.sessionStorage.setItem(storageKey, existing);
      }
      return existing;
    }
  } catch {
    // Fallback if sessionStorage is restricted
  }
  return generateOpaqueUuid();
};
