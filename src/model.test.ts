import { describe, it, expect } from 'vitest';
import { activeRoute, correctItem, counts, createItem, nextStop, parseStored, seedState, setItemStatus, skipStop, toggleItem, type State } from './model';
const start = (): State => ({ ...seedState(), trip: { phase: 'active', currentStopId: 'produce', visitedStopIds: [], lastView: 'aisle' } });
describe('Demo Store route engine', () => {
  it('routes all 16 items through the exact nine golden-path stops', () => {
    const s = start();
    expect(counts(s.items)).toEqual({ collected: 0, total: 16 });
    expect(activeRoute(s.items)).toEqual(['produce', 'meat', 'frozen', 'dairy', 'chips', 'italian', 'bakery', 'cereal', 'softdrinks']);
  });
  it('recomputes after collecting out of order and backtracks when needed', () => {
    let s = start();
    for (const i of s.items.filter(i => ['meat', 'frozen', 'dairy', 'chips', 'italian', 'bakery', 'cereal', 'softdrinks'].includes(i.stopId))) s = toggleItem(s, i.id);
    expect(nextStop(s.items, 'dairy')).toBe('produce');
    expect(activeRoute(s.items)).toEqual(['produce']);
    expect(counts(s.items).collected).toBe(13);
  });
  it('skip defers items behind pending stops, preserves totals, and can be restored', () => {
    const before = start(); const skipped = skipStop(before);
    expect(skipped.trip?.currentStopId).toBe('meat');
    expect(activeRoute(skipped.items).at(-1)).toBe('produce');
    expect(skipped.items.filter(i => i.status === 'deferred')).toHaveLength(3);
    expect(counts(skipped.items)).toEqual(counts(before.items));
    expect(before.items.every(i => i.status === 'pending')).toBe(true);
  });
  it('collects corrected tahini, removes its pending pin, and scopes the correction', () => {
    const s = start(); const tahini = s.items.find(i => i.name === 'Tahini')!;
    const corrected = correctItem(s, tahini.id, 'italian');
    expect(corrected.items.find(i => i.id === tahini.id)).toMatchObject({ stopId: 'italian', status: 'collected', locationVerified: true });
    expect(counts(corrected.items).collected).toBe(1);
    expect(corrected.corrections).toEqual({ 'demo-store': { tahini: 'italian' } });
    expect(createItem('tahini', undefined, corrected.corrections)).toMatchObject({ stopId: 'italian', locationVerified: true });
  });
  it('keeps denominator stable for missing items and recomputes on remove/uncheck', () => {
    let s = start(); const id = s.items[0].id;
    s = setItemStatus(s, id, 'out_of_stock'); expect(counts(s.items)).toEqual({ collected: 0, total: 16 });
    s = toggleItem(s, id); expect(counts(s.items).collected).toBe(1);
    s = toggleItem(s, id); expect(counts(s.items).collected).toBe(0);
    expect(counts(s.items.filter(i => i.id !== id)).total).toBe(15);
  });
  it('requeues deferred stops only after pending items and finishes with none', () => {
    let s = start(); s = { ...s, items: s.items.map(i => ({ ...i, status: 'collected' })) };
    expect(nextStop(s.items, 'softdrinks')).toBeNull();
    s = setItemStatus(s, s.items.find(i => i.name === 'Tahini')!.id, 'deferred');
    expect(nextStop(s.items, 'softdrinks')).toBe('cereal');
  });
});
describe('persistence fallback', () => {
  it('restores exact state and safely rejects malformed storage', () => {
    const initial = start(); const s = toggleItem(initial, initial.items[0].id); s.path = '/trip/stop/dairy';
    expect(parseStored(JSON.stringify(s))).toEqual(s);
    for (const raw of [null, '{broken', '{}', JSON.stringify({ ...s, items: [null] }), JSON.stringify({ ...s, trip: { phase: 'active' } }), JSON.stringify({ ...s, corrections: { x: { bad: null } } })]) expect(parseStored(raw).items).toHaveLength(16);
  });
});

import { matchCatalog } from './model';
describe('matchCatalog', () => {
  it('matches exact names and simple plurals', () => {
    expect(matchCatalog('milk')?.name).toBe('Milk');
    expect(matchCatalog('Tomato')?.name).toBe('Tomatoes');
    expect(matchCatalog('Egg')?.name).toBe('Eggs');
  });
  it('does not rename different groceries via loose substrings', () => {
    expect(matchCatalog('Almond milk')).toBeUndefined();
    expect(matchCatalog('Corn')).toBeUndefined();
    expect(matchCatalog('a')).toBeUndefined();
    expect(matchCatalog('')).toBeUndefined();
  });
});
