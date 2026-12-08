export type Status = 'pending' | 'collected' | 'out_of_stock' | 'deferred' | 'not_found';
export type Theme = 'green' | 'lavender' | 'cyan' | 'ink' | 'yellow' | 'yellowPale';
export interface Stop { id: string; label: string; name: string; theme: Theme }
export const STOPS: Stop[] = [
  { id: 'produce', label: '9L', name: 'Produce', theme: 'green' },
  { id: 'meat', label: '10A', name: 'Meat', theme: 'lavender' },
  { id: 'frozen', label: '5F', name: 'Frozen', theme: 'cyan' },
  { id: 'dairy', label: '4', name: 'Dairy', theme: 'ink' },
  { id: 'chips', label: '3', name: 'Chips', theme: 'yellow' },
  { id: 'italian', label: '8', name: 'Italian', theme: 'yellow' },
  { id: 'bakery', label: '10B', name: 'Bakery', theme: 'yellowPale' },
  { id: 'cereal', label: '7', name: 'Cereal', theme: 'yellow' },
  { id: 'softdrinks', label: '2', name: 'Soft drinks', theme: 'yellow' },
  { id: 'aisle1', label: '1', name: 'Aisle 1', theme: 'yellow' },
  { id: 'aisle5', label: '5', name: 'Aisle 5', theme: 'yellow' },
  { id: 'aisle6', label: '6', name: 'Aisle 6', theme: 'yellow' },
  { id: 'aisle4f', label: '4F', name: 'Freezer', theme: 'cyan' },
];
export const WALK_ORDER = STOPS.map(s => s.id);
export const stopById = (id: string) => STOPS.find(s => s.id === id) ?? STOPS[0];
const CATALOG_GROUPS: Record<string, string[]> = {
  produce: ['Apples', 'Bananas', 'Potatoes', 'Onions', 'Tomatoes', 'Lettuce', 'Carrots', 'Oranges'],
  meat: ['Chicken breast', 'Ground beef', 'Bacon', 'Salmon'],
  frozen: ['Frozen pizza', 'Ice cream', 'Frozen vegetables', 'Waffles'],
  dairy: ['Milk', 'Butter', 'Cheese', 'Eggs', 'Yogurt', 'Cream cheese'],
  chips: ["Lay’s chips", 'Pretzels', 'Popcorn', 'Crackers'],
  italian: ['Pasta', 'Pasta sauce', 'Olive oil'], bakery: ['Bread', 'Bagels', 'Tortillas', 'Muffins'],
  cereal: ['Cereal', 'Oatmeal', 'Peanut butter', 'Honey', 'Tahini'],
  softdrinks: ['Coca-Cola', 'Bottled water', 'Sparkling water', 'Orange juice'],
};
export const CATALOG = Object.entries(CATALOG_GROUPS).flatMap(([stopId, names]) => names.map(name => ({ name, stopId })));
export const SEED_NAMES = ['Milk', 'Frozen pizza', 'Butter', 'Bread', 'Cheese', 'Eggs', 'Potatoes', 'Apples', 'Bananas', 'Chicken breast', 'Coca-Cola', 'Cereal', 'Pasta', 'Tahini', 'Lay’s chips', 'Bottled water'];
export const normalize = (s: string) => s.toLowerCase().trim().replace(/[’']/g, '').replace(/s$/, '');
export function matchCatalog(name: string) {
  const q = normalize(name);
  if (!q) return undefined;
  // Only accept exact names or simple plural spellings (e.g. "Tomato" → "Tomatoes").
  // Looser substring matching renamed items such as "Almond milk" → "Milk" or "Corn" → "Popcorn".
  return CATALOG.find(c => normalize(c.name) === q) ?? CATALOG.find(c => {
    const n = normalize(c.name);
    return q.length >= 3 && n.startsWith(q) && /^[a-z]{0,2}$/.test(n.slice(q.length));
  });
}
export interface Item { id: string; name: string; stopId: string; status: Status; locationVerified: boolean; corrected?: boolean; addedAt: number }
export interface Trip { phase: 'preview' | 'active' | 'review' | 'complete'; currentStopId: string; visitedStopIds: string[]; lastView: 'aisle' | 'map' }
export interface LogEvent { at: string; type: string; detail: string }
export interface State {
  version: 1; listName: string; items: Item[]; trip: Trip | null; path: string;
  activeStore: string; corrections: Record<string, Record<string, string>>; keepUnfound: boolean; events: LogEvent[];
}
export function createItem(name: string, stopId?: string, corrections: State['corrections'] = {}): Item {
  const match = matchCatalog(name);
  const canonical = match?.name ?? name.trim();
  const correctedStop = corrections['demo-store']?.[normalize(canonical)];
  return { id: crypto.randomUUID(), name: canonical, stopId: stopId ?? correctedStop ?? match?.stopId ?? 'produce', status: 'pending', locationVerified: !!correctedStop || normalize(canonical) !== 'tahini', corrected: !!correctedStop, addedAt: Date.now() };
}
export function seedState(): State {
  return { version: 1, listName: 'Weekly groceries', items: SEED_NAMES.map(n => createItem(n)), trip: null, path: '/', activeStore: 'demo-store', corrections: {}, keepUnfound: true, events: [] };
}
export const counts = (items: Item[]) => ({ collected: items.filter(i => i.status === 'collected').length, total: items.length });
export const orderedItems = (items: Item[]) => [...items].sort((a, b) => WALK_ORDER.indexOf(a.stopId) - WALK_ORDER.indexOf(b.stopId) || a.addedAt - b.addedAt);
export function activeRoute(items: Item[]): string[] {
  const pending = WALK_ORDER.filter(s => items.some(i => i.stopId === s && i.status === 'pending'));
  const deferred = WALK_ORDER.filter(s => !pending.includes(s) && items.some(i => i.stopId === s && i.status === 'deferred'));
  return [...pending, ...deferred];
}
export function nextStop(items: Item[], current: string): string | null {
  const afterThenBefore = (status: Status) => {
    const ids = WALK_ORDER.filter(s => s !== current && items.some(i => i.stopId === s && i.status === status));
    return ids.find(s => WALK_ORDER.indexOf(s) > WALK_ORDER.indexOf(current)) ?? ids[0];
  };
  return afterThenBefore('pending') ?? afterThenBefore('deferred') ?? null;
}
export function toggleItem(state: State, id: string): State {
  return { ...state, items: state.items.map(i => i.id === id ? { ...i, status: i.status === 'collected' ? 'pending' : 'collected' } : i) };
}
export function setItemStatus(state: State, id: string, status: Status): State {
  return { ...state, items: state.items.map(i => i.id === id ? { ...i, status } : i) };
}
export function skipStop(state: State): State {
  if (!state.trip) return state;
  const current = state.trip.currentStopId;
  const items = state.items.map(i => i.stopId === current && i.status === 'pending' ? { ...i, status: 'deferred' as Status } : i);
  const next = nextStop(items, current);
  return { ...state, items, trip: { ...state.trip, currentStopId: next ?? current, visitedStopIds: [...new Set([...state.trip.visitedStopIds, current])] }, path: next ? `/trip/stop/${next}${state.trip.lastView === 'map' ? '/map' : ''}` : '/trip/review' };
}
export function correctItem(state: State, id: string, stopId: string): State {
  const item = state.items.find(i => i.id === id);
  if (!item) return state;
  return { ...state, items: state.items.map(i => i.id === id ? { ...i, stopId, status: 'collected', locationVerified: true, corrected: true } : i), corrections: { ...state.corrections, [state.activeStore]: { ...state.corrections[state.activeStore], [normalize(item.name)]: stopId } } };
}
export const STORAGE_KEY = 'll.v1';
export function parseStored(raw: string | null): State {
  try {
    const s = JSON.parse(raw ?? 'null');
    const statuses = ['pending', 'collected', 'out_of_stock', 'deferred', 'not_found'];
    if (!s || s.version !== 1 || !Array.isArray(s.items) || typeof s.path !== 'string' || typeof s.listName !== 'string' || s.activeStore !== 'demo-store' || !s.corrections || typeof s.corrections !== 'object' || Array.isArray(s.corrections)) return seedState();
    if (!s.items.every((i: Item) => i && typeof i.id === 'string' && typeof i.name === 'string' && STOPS.some(stop => stop.id === i.stopId) && statuses.includes(i.status) && typeof i.addedAt === 'number' && typeof i.locationVerified === 'boolean')) return seedState();
    if (s.trip && (!['preview', 'active', 'review', 'complete'].includes(s.trip.phase) || !STOPS.some(stop => stop.id === s.trip.currentStopId) || !Array.isArray(s.trip.visitedStopIds) || !['map', 'aisle'].includes(s.trip.lastView))) return seedState();
    for (const mapping of Object.values(s.corrections)) {
      if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping) || !Object.values(mapping).every(id => STOPS.some(stop => stop.id === id))) return seedState();
    }
    return { ...s, events: Array.isArray(s.events) ? s.events.slice(-1000) : [], keepUnfound: s.keepUnfound !== false };
  } catch { return seedState(); }
}
