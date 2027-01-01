import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../data/studioData';
import {
  calculateOrbitSlot,
  countProjectsByCategory,
  filterProjects,
  formatProjectMeta,
  generateInquiryReference,
  getAdjacentProject,
  getFrontOrbitIndex,
  hasValidationErrors,
  isSafeImageUrl,
  mergePosters,
  validateInquiryForm,
} from './portfolio';

test('filterProjects returns all 23 Dark Pro posters when filter is All Posters', () => {
  const result = filterProjects(PROJECTS, 'All Posters');
  assert.equal(result.length, 23);
});

test('filterProjects filters strictly by poster category', () => {
  const seasonal = filterProjects(PROJECTS, 'Seasonal');
  assert.equal(seasonal.length, 11);
  assert.ok(seasonal.every((p) => p.category === 'Seasonal'));

  const promo = filterProjects(PROJECTS, 'Promotional');
  assert.equal(promo.length, 8);
  assert.ok(promo.every((p) => p.category === 'Promotional'));

  const charArt = filterProjects(PROJECTS, 'Character Art');
  assert.equal(charArt.length, 4);
  assert.ok(charArt.every((p) => p.category === 'Character Art'));
});

test('countProjectsByCategory matches filtered length', () => {
  assert.equal(countProjectsByCategory(PROJECTS, 'Seasonal'), 11);
  assert.equal(countProjectsByCategory(PROJECTS, 'All Posters'), 23);
});

test('getAdjacentProject wraps around forward and backward', () => {
  const first = PROJECTS[0];
  const last = PROJECTS[PROJECTS.length - 1];

  assert.equal(getAdjacentProject(PROJECTS, first.id, 'prev')?.id, last.id);
  assert.equal(getAdjacentProject(PROJECTS, last.id, 'next')?.id, first.id);
  assert.equal(getAdjacentProject(PROJECTS, first.id, 'next')?.id, PROJECTS[1].id);
  assert.equal(getAdjacentProject(PROJECTS, 'missing-id', 'next'), null);
});

test('formatProjectMeta joins metadata with typographic middot separators', () => {
  assert.equal(
    formatProjectMeta({ category: 'Seasonal', year: '2026', location: 'Kerala, IN' }),
    'Seasonal · 2026 · Kerala, IN'
  );
});

test('validateInquiryForm rejects empty and malformed inputs', () => {
  const errors = validateInquiryForm({
    name: '',
    email: 'invalid-email',
    company: '',
    service: '',
    budget: '',
    brief: 'Short',
  });

  assert.equal(hasValidationErrors(errors), true);
  assert.ok(errors.name);
  assert.ok(errors.email);
  assert.ok(errors.service);
  assert.ok(errors.budget);
  assert.ok(errors.brief);
});

test('validateInquiryForm accepts complete valid poster commission request', () => {
  const errors = validateInquiryForm({
    name: 'Nafih Rahman',
    email: 'nafih@example.com',
    company: 'Dark Pro Client',
    service: 'Social & Promo Posters',
    budget: '₹100 – ₹500',
    brief: 'Need a bold green Malayalam poster for an anime event.',
  });

  assert.equal(hasValidationErrors(errors), false);
});

test('generateInquiryReference pads sequence number cleanly with DP prefix', () => {
  assert.equal(generateInquiryReference(1, 2026), 'DP-2026-001');
  assert.equal(generateInquiryReference(42, 2027), 'DP-2027-042');
});

test('calculateOrbitSlot centers a single poster cleanly at full scale', () => {
  const slot = calculateOrbitSlot(0, 1, 1.2);
  assert.equal(slot.xRatio, 0);
  assert.equal(slot.scale, 1);
  assert.equal(slot.opacity, 1);
  assert.equal(slot.depth, 1);
});

test('calculateOrbitSlot places front poster larger and higher z-index than back poster', () => {
  const front = calculateOrbitSlot(0, 4, 0);
  const back = calculateOrbitSlot(2, 4, 0);
  assert.ok(front.scale > back.scale);
  assert.ok(front.opacity > back.opacity);
  assert.ok(front.zIndex > back.zIndex);
});

test('getFrontOrbitIndex identifies which poster is closest to the viewer', () => {
  assert.equal(getFrontOrbitIndex(5, 0), 0);
  // Rotating backward by 1 slot brings index 1 to angle 0 (front)
  const step = (Math.PI * 2) / 5;
  assert.equal(getFrontOrbitIndex(5, -step), 1);
  assert.equal(getFrontOrbitIndex(5, step), 4);
  assert.equal(getFrontOrbitIndex(1, 2.5), 0);
});

test('isSafeImageUrl accepts safe web and local asset URLs and rejects dangerous schemes', () => {
  assert.equal(isSafeImageUrl('https://example.com/poster.png'), true);
  assert.equal(isSafeImageUrl('http://example.com/poster.jpg'), true);
  assert.equal(isSafeImageUrl('/assets/aistudio/image_123.png'), true);
  assert.equal(isSafeImageUrl('/uploads/abc.png'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageUrl('/assets/../secret.txt'), false);
  assert.equal(isSafeImageUrl(''), false);
});

test('mergePosters prepends custom posters and hides deleted poster ids', () => {
  const base = PROJECTS.slice(0, 2);
  const custom = { ...PROJECTS[2], id: 'custom-drop' };
  const merged = mergePosters(base, [custom], [base[0].id]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'custom-drop');
  assert.equal(merged[1].id, base[1].id);
});
