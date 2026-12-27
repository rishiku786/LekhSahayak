import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSubmissionFingerprint,
  createIdempotencyTracker,
  getGuestSubmissionContext,
} from '../src/utils/idempotency.js';

test('generates a UUID v4-style Idempotency-Key and reuses it across identical retries', () => {
  const tracker = createIdempotencyTracker();
  const payload = {
    message: 'Broken water pipe near Sector 14',
    lat: 28.1989,
    lng: 76.6191,
    locationText: '',
    images: [{ name: 'pipe.png', size: 120, lastModified: 1700000, type: 'image/png' }],
  };

  const firstKey = tracker.getKeyForPayload(payload);
  const retryKey = tracker.getKeyForPayload({
    ...payload,
    message: '  Broken water pipe near Sector 14  ',
  });

  assert.ok(firstKey.length >= 16);
  assert.equal(retryKey, firstKey);
});

test('generates a new Idempotency-Key when complaint content, location, or images change', () => {
  const tracker = createIdempotencyTracker();
  const basePayload = {
    message: 'Streetlight broken',
    lat: null,
    lng: null,
    locationText: 'Sector 14, Rewari',
    images: [],
  };

  const key1 = tracker.getKeyForPayload(basePayload);
  const key2 = tracker.getKeyForPayload({ ...basePayload, message: 'Streetlight broken urgently' });
  const key3 = tracker.getKeyForPayload({
    ...basePayload,
    message: 'Streetlight broken urgently',
    images: [{ name: 'a.jpg', size: 500, lastModified: 1, type: 'image/jpeg' }],
  });

  assert.notEqual(key2, key1);
  assert.notEqual(key3, key2);
});

test('resets key after successful submission so subsequent reports get a fresh key', () => {
  const tracker = createIdempotencyTracker();
  const payload = { message: 'Pothole near gate', lat: null, lng: null, locationText: 'Gate 1', images: [] };

  const key1 = tracker.getKeyForPayload(payload);
  tracker.reset();
  const key2 = tracker.getKeyForPayload(payload);

  assert.notEqual(key2, key1);
});

test('computeSubmissionFingerprint stays deterministic and getGuestSubmissionContext returns non-empty opaque ID', () => {
  const fp1 = computeSubmissionFingerprint({ message: 'Test', lat: 1, lng: 2 });
  const fp2 = computeSubmissionFingerprint({ message: 'Test', lat: '1', lng: '2' });
  assert.equal(fp1, fp2);

  const guestCtx = getGuestSubmissionContext();
  assert.equal(typeof guestCtx, 'string');
  assert.ok(guestCtx.length >= 12);
});
