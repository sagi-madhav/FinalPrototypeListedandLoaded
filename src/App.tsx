import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ShoppingCart, Route, Plus, MapPin, Map as MapIcon, List, Home, Eye, ScanLine, Download, Camera, Search, X, Check, ChevronsRight, Leaf, Snowflake, Milk, Beef, Wheat, Package, ChevronRight, CheckCheck, CircleHelp, RotateCcw, Play, Pause, SquarePen, Upload, CheckCircle2, LocateFixed } from 'lucide-react';
import StoreMap from './StoreMap';
import { CATALOG, SEED_NAMES, STOPS, STORAGE_KEY, WALK_ORDER, activeRoute, correctItem, counts, createItem, matchCatalog, nextStop, normalize, orderedItems, parseStored, seedState, setItemStatus, skipStop, stopById, toggleItem, type Item, type State, type Status, type Stop } from './model';

type Update = (s: State) => State;
type Sheet = { type: 'missing' | 'where'; itemId: string } | { type: 'assign'; names: string[]; imported: Item[]; replace: boolean };
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo') === '1';
const recording = params.get('frame') === 'iphone';
const logging = params.get('log') === '1';
const icons: Record<string, typeof Leaf> = { produce: Leaf, meat: Beef, frozen: Snowflake, dairy: Milk, bakery: Wheat };

function Action({ children, onClick, color = 'ink', disabled, forward = false, className = '' }: { children: ReactNode; onClick?: () => void; color?: string; disabled?: boolean; forward?: boolean; className?: string }) {
  return <button className={`action ${color} ${className}`} onClick={onClick} disabled={disabled}>{children}{forward && <ArrowRight size={19} aria-hidden="true" />}</button>;
}
function Tile({ title, text, color, icon: Icon, onClick, wide = false }: { title: string; text: string; color: string; icon: typeof Plus; onClick: () => void; wide?: boolean }) {
  return <button className={`feature-tile ${color} ${wide ? 'wide' : ''}`} onClick={onClick}><Icon size={26} strokeWidth={1.7} aria-hidden="true" /><span className="tile-text"><strong>{title}</strong><span>{text}</span></span><ArrowRight size={18} className="tile-arrow" aria-hidden="true" /></button>;
}
function SearchField({ value, onChange, placeholder = 'Search groceries' }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <div className="search-field"><Search size={18} aria-hidden="true" /><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />{value && <button aria-label="Clear search" onClick={() => onChange('')}><X size={18} /></button>}</div>;
}
function StatusCard({ stop, collected, total, review = false }: { stop?: Stop; collected: number; total: number; review?: boolean }) {
  const Icon = stop ? icons[stop.id] ?? Package : CheckCheck;
  return <section className={`status-card ${review ? 'lavender' : stop?.theme ?? 'yellowPale'}`} aria-label={`${review ? 'Trip review' : stop?.name}, ${collected} of ${total} collected`}>
    <div><span className="eyebrow">{review ? 'Trip review' : 'Now shopping'}</span><h1>{review ? 'Items collected' : stop?.name}</h1><span className="aisle-caption">{review ? 'A final look before you go.' : `Aisle ${stop?.label}`}</span></div><div className="status-right"><Icon size={27} strokeWidth={1.6} aria-hidden="true" /><span className="count-badge">{collected}<span>/{total}</span></span></div>
  </section>;
}
function Banner({ total }: { total: number }) { return <div className="list-banner"><div><span className="eyebrow">All your essentials</span><h1>Shopping List</h1></div><span>{total}</span></div>; }
function ItemRow({ item, mode, onToggle, onMissing, onRemove, onJump, onSelect, selected = false }: { item: Item; mode: 'pre' | 'trip' | 'full' | 'layout' | 'review' | 'missing' | 'edit'; onToggle: () => void; onMissing: () => void; onRemove: () => void; onJump: () => void; onSelect?: () => void; selected?: boolean }) {
  const stop = stopById(item.stopId);
  const checked = item.status === 'collected';
  const trip = mode === 'trip' || mode === 'full';
  const isButton = mode !== 'layout';
  const tag = item.status === 'deferred' ? 'Later' : item.status === 'not_found' ? 'Not found' : item.status === 'out_of_stock' ? 'Out of stock' : item.corrected ? `Found in Aisle ${stop.label}` : !item.locationVerified ? `Aisle ${stop.label} ?` : '';
  return <div className={`item-row ${checked ? 'is-checked' : ''} ${selected ? 'is-selected' : ''}`}>
    <button className="row-main" role={trip ? 'checkbox' : undefined} aria-checked={trip ? checked : undefined} aria-label={trip ? `${item.name}${tag ? `, ${tag}` : ''}` : undefined} onClick={isButton ? onSelect ?? onToggle : onJump}>
      <span className={`check-circle ${checked && trip ? 'checked' : ''}`} aria-hidden="true">{checked && trip && <Check size={17} strokeWidth={3} />}</span>
      <span className="item-copy"><span className="item-name" title={item.name}>{item.name}</span>{tag && <span className="item-tag">{tag}</span>}</span>
    </button>
    {(mode === 'pre' || mode === 'edit') ? <button className="remove-button" onClick={onRemove} aria-label={`Remove ${item.name}`}>Remove</button>
      : mode === 'trip' ? !checked && <button className="cant-find" onClick={onMissing} aria-label={`Can't find ${item.name}`}>Can't find</button>
      : <button className="aisle-link" onClick={onSelect ?? onJump} aria-label={`View ${item.name} in Aisle ${stop.label}`}>{mode === 'review' || mode === 'missing' ? <ChevronRight size={19} /> : stop.label}</button>}
  </div>;
}
function LocationPicker({ title = 'Where was it?', onChoose, onNotFound, subtitle = 'Your correction is saved for this store only.' }: { title?: string; subtitle?: string; onChoose: (id: string) => void; onNotFound?: () => void }) {
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '4F', '5F', 'Bakery', 'Meat shop', 'Produce'];
  const stopFor = (label: string) => label === 'Bakery' ? 'bakery' : label === 'Meat shop' ? 'meat' : label === 'Produce' ? 'produce' : STOPS.find(s => s.label === label)!.id;
  return <div className="location-picker"><h2>{title}</h2><p>{subtitle}</p><div className="aisle-chips">{labels.map(l => <button key={l} className={l.length > 3 ? 'long-chip' : ''} onClick={() => onChoose(stopFor(l))} aria-label={`${title === 'Which aisle?' ? 'Assign to' : 'Found in'} ${l.length > 3 ? l : `Aisle ${l}`}`}>{l}</button>)}</div>{onNotFound && <button className="text-button" onClick={onNotFound}>Didn't find</button>}</div>;
}

export default function App() {
  const [state, setState] = useState<State>(() => {
    let stored: State;
    try { stored = parseStored(localStorage.getItem(STORAGE_KEY)); } catch { stored = seedState(); }
    const hash = window.location.hash.slice(1);
    if (hash && hash.startsWith('/')) stored.path = hash;
    if (stored.path.startsWith('/trip') && !stored.trip) stored.path = '/';
    return stored;
  });
  const [search, setSearch] = useState('');
  const [addText, setAddText] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [paste, setPaste] = useState('');
  const [scanPhase, setScanPhase] = useState<'idle' | 'reading' | 'ready'>('idle');
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [selectedMissing, setSelectedMissing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void; id: number } | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  const [beat, setBeat] = useState(0);
  const [callouts, setCallouts] = useState(false);
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const trail = useRef<string[]>([]);
  const currentRef = useRef(state); currentRef.current = state;
  const path = state.path;
  const isTrip = path.startsWith('/trip/') && !['/trip/preview', '/trip/done'].includes(path);
  const stopMatch = path.match(/^\/trip\/stop\/([^/]+)(\/map)?$/);
  const currentId = stopMatch?.[1] ?? state.trip?.currentStopId ?? activeRoute(state.items)[0] ?? 'produce';
  const currentStop = stopById(currentId);
  const mapView = !!stopMatch?.[2];
  const stats = counts(state.items);
  const next = nextStop(state.items, currentId);
  const missing = state.items.filter(i => i.status !== 'collected' && i.status !== 'out_of_stock');
  const outOfStock = state.items.filter(i => i.status === 'out_of_stock');
  const showToast = useCallback((message: string, undo?: () => void) => setToast({ message, undo, id: Date.now() }), []);
  const log = useCallback((s: State, type: string, detail: string): State => logging ? { ...s, events: [...s.events, { at: new Date().toISOString(), type, detail }].slice(-1000) } : s, []);
  const update = useCallback((fn: Update, type = 'change', detail = '') => setState(s => log(fn(s), type, detail)), [log]);
  const go = useCallback((dest: string, remember = true) => {
    if (remember) trail.current.push(currentRef.current.path);
    update(s => ({ ...s, path: dest }), 'screen_view', dest);
    setSearch('');
  }, [update]);
  const goHome = () => {
    setAutoplay(false);
    go('/');
  };
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* Storage is optional. */ }
    const hash = `#${state.path}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }, [state]);
  useEffect(() => {
    const handler = () => {
      const dest = window.location.hash.slice(1) || '/';
      if (dest === currentRef.current.path) return;
      const s = currentRef.current;
      const guarded = s.trip && (s.trip.phase === 'active' || s.trip.phase === 'review') && !dest.startsWith('/trip/') ? '/trip/review' : dest;
      update(s => ({ ...s, path: guarded }), 'screen_view', guarded);
      setSearch('');
    };
    window.addEventListener('hashchange', handler); return () => window.removeEventListener('hashchange', handler);
  }, [update]);
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0); mainRef.current?.focus({ preventScroll: true }); setSheet(null);
    document.title = `Listed & Loaded — ${path === '/' ? 'Shop in store order' : path.startsWith('/trip/stop/') ? stopById(path.split('/')[3]).name : path === '/trip/review' ? 'Trip review' : path === '/trip/preview' ? 'Route preview' : path.includes('list') ? 'Shopping list' : 'Plan your trip'}`;
  }, [path]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 5200); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (sheet && !dialogRef.current?.open) dialogRef.current?.showModal();
    else if (!sheet && dialogRef.current?.open) dialogRef.current.close();
  }, [sheet]);
  const back = () => {
    // Going back must not record the screen being left, or Back would bounce between two screens.
    let previous = trail.current.pop();
    while (previous === path) previous = trail.current.pop();
    if (isTrip) go(previous?.startsWith('/trip/') && previous !== '/trip/preview' ? previous : '/trip/review', false);
    else go(previous && !(previous.startsWith('/trip/') && !state.trip) ? previous : '/', false);
  };
  const jump = (id: string, map = state.trip?.lastView === 'map', requireItems = false) => {
    if (requireItems && !state.items.some(i => i.stopId === id && (i.status === 'pending' || i.status === 'deferred'))) { showToast(`Nothing on your list in Aisle ${stopById(id).label}.`); return; }
    update(s => ({ ...s, trip: { phase: 'active', currentStopId: id, visitedStopIds: s.trip?.visitedStopIds ?? [], lastView: map ? 'map' : 'aisle' } }), 'jump', id);
    go(`/trip/stop/${id}${map ? '/map' : ''}`);
  };
  const begin = () => {
    if (!state.items.length) return;
    const items = state.items.map(i => ({ ...i, status: 'pending' as Status }));
    const first = activeRoute(items)[0] ?? 'produce';
    update(s => ({ ...s, items, trip: { phase: 'active', currentStopId: first, visitedStopIds: [], lastView: 'aisle' } }), 'begin_trip');
    go(`/trip/stop/${first}`);
  };
  const review = () => { update(s => ({ ...s, trip: s.trip ? { ...s.trip, phase: 'review' } : null })); go('/trip/review'); };
  const toggle = (item: Item) => {
    if (!isTrip) { showToast('Items are checked off once your trip begins.'); return; }
    update(s => toggleItem(s, item.id), 'check_off', `${item.name}: ${item.status !== 'collected'}`);
    try { navigator.vibrate?.(10); } catch { /* Optional feedback. */ }
  };
  const remove = (item: Item) => {
    const idx = state.items.findIndex(i => i.id === item.id);
    update(s => ({ ...s, items: s.items.filter(i => i.id !== item.id) }), 'remove', item.name);
    showToast(`Removed ${item.name}`, () => update(s => { const items = [...s.items]; if (!items.some(i => i.id === item.id)) items.splice(idx, 0, item); return { ...s, items }; }, 'undo', 'remove'));
  };
  const mark = (item: Item, status: Status) => {
    update(s => setItemStatus(s, item.id, status), 'missing_item', `${item.name}: ${status}`);
    setSheet(null);
    const message = status === 'out_of_stock' ? `Marked ${item.name} out of stock` : status === 'deferred' ? `${item.name} moved to the end of your route` : `${item.name} marked not found`;
    showToast(message, () => update(s => setItemStatus(s, item.id, item.status), 'undo', 'missing_item'));
  };
  const correct = (item: Item, id: string) => {
    update(s => correctItem(s, item.id, id), 'correction', `${item.name}: ${id}`); setSheet(null);
    showToast(`Saved — ${item.name} is in Aisle ${stopById(id).label} at this store.`);
  };
  const skip = () => {
    const before = state;
    const skippedIds = before.items.filter(i => i.stopId === currentId && i.status === 'pending').map(i => i.id);
    update(s => skipStop({ ...s, trip: s.trip ? { ...s.trip, currentStopId: currentId } : null }), 'skip', currentId);
    showToast(`Skipped Aisle ${currentStop.label}`, () => update(s => ({ ...s, items: s.items.map(i => skippedIds.includes(i.id) && i.status === 'deferred' ? { ...i, status: 'pending' } : i), trip: before.trip, path: before.path }), 'undo', 'skip'));
  };
  const addKnown = (name: string, id?: string) => {
    if (state.items.some(i => normalize(i.name) === normalize(matchCatalog(name)?.name ?? name))) { showToast('Already on your list.'); return; }
    const item = createItem(name, id, state.corrections);
    update(s => ({ ...s, items: [...s.items, item] }), 'add_item', item.name); setAddText(''); setSearch('');
    const behind = isTrip && WALK_ORDER.indexOf(item.stopId) < WALK_ORDER.indexOf(currentId);
    showToast(behind ? `Added — Aisle ${stopById(item.stopId).label} is behind you. It's on your route at the end.` : `Added ${item.name}`);
  };
  const add = (name: string) => {
    if (!name.trim()) return;
    if (matchCatalog(name)) addKnown(name);
    else if (state.items.some(i => normalize(i.name) === normalize(name))) showToast('Already on your list.');
    else setSheet({ type: 'assign', names: [name.trim()], imported: [], replace: false });
  };
  const importNames = (text: string) => {
    const names = text.split(/[\n,]+/).map(n => n.replace(/^\s*(?:[-•*]+|\d+[.)])\s*/, '').trim()).filter(Boolean);
    if (!names.length) { showToast('Paste at least one item to import.'); return; }
    const unique = [...new Map(names.map(n => [normalize(matchCatalog(n)?.name ?? n), n])).values()];
    const known = unique.filter(n => matchCatalog(n)).map(n => createItem(n, undefined, state.corrections));
    const unknown = unique.filter(n => !matchCatalog(n));
    if (unknown.length) setSheet({ type: 'assign', names: unknown, imported: known, replace: true });
    else { update(s => ({ ...s, items: known, listName: 'Weekly groceries', trip: null }), 'import', `${known.length} items`); go('/list/weekly'); }
  };
  const assign = (id: string) => {
    if (sheet?.type !== 'assign') return;
    const item = createItem(sheet.names[0], id, state.corrections);
    const imported = [...sheet.imported, item];
    if (sheet.names.length > 1) setSheet({ ...sheet, names: sheet.names.slice(1), imported });
    else {
      const replacing = sheet.replace;
      update(s => ({ ...s, items: replacing ? imported : [...s.items, ...imported.filter(i => !s.items.some(existing => normalize(existing.name) === normalize(i.name)))], trip: replacing ? null : s.trip }), 'assign_aisle', item.name);
      setSheet(null); setAddText(''); setSearch('');
      if (replacing) go('/list/weekly'); else showToast(`Added ${item.name}`);
    }
  };
  const newList = () => { update(s => ({ ...s, items: [], listName: 'New list', trip: null })); setEditorOpen(false); go('/list/weekly/edit'); };
  const loadSample = (dest = '/list/weekly') => { update(s => ({ ...s, items: SEED_NAMES.map(n => createItem(n, undefined, s.corrections)), listName: 'Weekly groceries', trip: null }), 'load_sample'); go(dest); };
  const returnToMap = () => {
    const items = state.items.map(i => i.status === 'deferred' || i.status === 'not_found' ? { ...i, status: 'pending' as Status } : i);
    const first = activeRoute(items)[0] ?? currentId;
    update(s => ({ ...s, items })); jump(first, true);
  };
  const finish = () => { setAutoplay(false); update(s => ({ ...s, trip: s.trip ? { ...s.trip, phase: 'complete' } : null }), 'finish_trip'); go('/trip/done'); };
  const finishHome = () => {
    update(s => {
      const leftover = s.keepUnfound ? s.items.filter(i => i.status !== 'collected').map(i => ({ ...i, status: 'pending' as Status })) : [];
      // Prototype: never leave an empty list behind — fall back to the premade 16-item list for the next run.
      if (!leftover.length) return { ...s, trip: null, items: SEED_NAMES.map(n => createItem(n, undefined, s.corrections)), listName: 'Weekly groceries' };
      return { ...s, trip: null, items: leftover, listName: 'Next shopping trip' };
    }); go('/');
  };
  const row = (item: Item, mode: Parameters<typeof ItemRow>[0]['mode']) => <ItemRow key={item.id} item={item} mode={mode} onToggle={() => toggle(item)} onRemove={() => remove(item)} onMissing={() => { setSheet({ type: 'missing', itemId: item.id }); update(s => s, 'cant_find', item.name); }} onJump={() => isTrip ? jump(item.stopId, false) : showToast(`${item.name} · Aisle ${stopById(item.stopId).label}`)} onSelect={mode === 'review' ? () => { setSelectedMissing(item.id); go('/trip/missing'); } : mode === 'missing' ? () => setSelectedMissing(item.id) : undefined} selected={mode === 'missing' && selectedMissing === item.id} />;
  const filtered = (items: Item[]) => items.filter(i => normalize(i.name).includes(normalize(search)));
  const routeInfo = activeRoute(state.items).map(id => stopById(id));
  const chosenMissing = state.items.find(i => i.id === selectedMissing && i.status !== 'collected') ?? missing[0] ?? outOfStock[0];
  const sheetItem = sheet && 'itemId' in sheet ? state.items.find(i => i.id === sheet.itemId) : undefined;

  const reset = useCallback(() => {
    setAutoplay(false); setBeat(0); setToast(null); setSheet(null); setSearch(''); setScanPhase('idle'); trail.current = [];
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* Optional persistence. */ }
    setState(seedState());
  }, []);
  const presentBeat = useCallback((n: number) => {
    const b = Math.max(0, Math.min(10, n)); setBeat(b); setAutoplay(false); setSearch('');
    let s = seedState();
    if (b === 0) s.path = '/';
    else if (b === 1) { s.path = '/new/import'; setPaste(SEED_NAMES.join('\n')); }
    else if (b === 2) s.path = '/list/weekly';
    else if (b === 3) { s.path = '/trip/preview'; s.trip = { phase: 'preview', currentStopId: 'produce', visitedStopIds: [], lastView: 'aisle' }; }
    else {
      const stop = b <= 4 ? 'produce' : b === 5 ? 'meat' : b <= 7 ? 'dairy' : b === 8 ? 'cereal' : 'softdrinks';
      const stopIndex = WALK_ORDER.indexOf(stop);
      s.items = s.items.map(i => ({ ...i, status: WALK_ORDER.indexOf(i.stopId) < stopIndex || b >= 10 ? 'collected' : 'pending' }));
      if (b === 4) s.items = s.items.map(i => i.name === 'Apples' ? { ...i, status: 'collected' } : i);
      if (b >= 8) s.items = s.items.map(i => i.name === 'Tahini' ? { ...i, status: 'deferred' } : i.name === 'Cereal' ? { ...i, status: 'collected' } : i);
      s.trip = { phase: b === 10 ? 'review' : 'active', currentStopId: stop, visitedStopIds: WALK_ORDER.slice(0, stopIndex), lastView: b === 7 ? 'map' : 'aisle' };
      s.path = b === 10 ? '/trip/review' : `/trip/stop/${stop}${b === 7 ? '/map' : ''}`;
    }
    setState(s);
  }, []);
  useEffect(() => {
    if (!demo) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey || currentRef.current.path === '/new/scan') return;
      if (e.key.toLowerCase() === 'r') reset();
      if (e.key === ']') presentBeat(beat + 1);
      if (e.key === '[') presentBeat(beat - 1);
    };
    window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler);
  }, [beat, reset, presentBeat]);
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => {
      setState(s => {
        const first = s.items.find(i => i.stopId === s.trip?.currentStopId && i.status === 'pending');
        if (first) return log(toggleItem(s, first.id), 'check_off', `autoplay: ${first.name}`);
        const next = nextStop(s.items, s.trip?.currentStopId ?? 'produce');
        if (!next) return { ...s, path: '/trip/review', trip: s.trip ? { ...s.trip, phase: 'review' } : null };
        return { ...s, path: `/trip/stop/${next}`, trip: { phase: 'active', currentStopId: next, visitedStopIds: [...new Set([...(s.trip?.visitedStopIds ?? []), s.trip?.currentStopId ?? 'produce'])], lastView: 'aisle' }, items: s.items.map(i => i.stopId === next && i.status === 'deferred' ? { ...i, status: 'pending' } : i) };
      });
    }, 1200);
    return () => window.clearInterval(timer);
  }, [autoplay, log]);
  useEffect(() => { if (path === '/trip/review' || path === '/trip/done') setAutoplay(false); }, [path]);
  const demoJump = (dest: string) => {
    const s = seedState();
    if (dest.startsWith('/trip/')) {
      const id = dest.match(/stop\/([^/]+)/)?.[1] ?? 'produce';
      s.trip = { phase: dest === '/trip/preview' ? 'preview' : dest === '/trip/done' ? 'complete' : dest === '/trip/review' ? 'review' : 'active', currentStopId: id, visitedStopIds: [], lastView: dest.endsWith('/map') ? 'map' : 'aisle' };
      if (['/trip/review', '/trip/missing', '/trip/done'].includes(dest)) s.items = s.items.map(i => ({ ...i, status: i.name === 'Tahini' ? 'deferred' : 'collected' }));
    }
    s.path = dest; if (dest.endsWith('/edit')) s.items = [];
    setAutoplay(false); setSearch(''); setState(s);
  };
  const exportLog = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state.events, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'listed-loaded-session.json'; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const startAuto = () => { if (autoplay) { setAutoplay(false); return; } if (!state.trip || state.trip.phase !== 'active') { demoJump('/trip/stop/produce'); } setAutoplay(true); };
  const screenTitle = path === '/' ? 'Home' : stopMatch ? `${currentStop.name}${mapView ? ' map' : ''}` : path.split('/').at(-1)?.replace('weekly', 'Shopping list');
  const queryResults = search ? filtered(state.items) : [];
  const activeTrip = !!state.trip && ['active', 'review'].includes(state.trip.phase);

  let content: ReactNode;
  if (path === '/') content = <>
    <div className="home-intro"><span className="eyebrow">A little planning. A better trip.</span><h1>Good groceries.<br />Great game plan.</h1></div>
    {activeTrip && <button className="resume-card" onClick={() => jump(state.trip!.currentStopId)}><span><strong>Pick up where you left off</strong><small>{stats.collected}/{stats.total} collected · Demo Store</small></span><ArrowRight size={22} /></button>}
    <section className="hero-card"><span className="eyebrow">Plan a trip</span><div className="hero-icon"><Route size={38} strokeWidth={1.6} /></div><h2>Shopping with<br />precision.</h2><p>Your list. Your store.<br />One smooth route.</p><Action forward onClick={() => go('/new')}>Get Started</Action><span className="hero-decoration" aria-hidden="true" /></section>
    <div className="section-heading"><h2>Get Started</h2><span>Less wandering, more living.</span></div>
    <div className="tile-grid"><Tile title="Create List" text="Create new shopping list" color="green" icon={Plus} onClick={() => go('/new')} /><Tile title="Store Locator" text="Find supported stores" color="cyan" icon={MapPin} onClick={() => go('/stores')} /><Tile title="Store Layout" text="View map of the store layout" color="lavender" icon={MapIcon} onClick={() => go('/map')} wide /><Tile title="View List" text="View your lists" color="green" icon={Eye} onClick={() => go('/lists')} wide /></div>
    <div className="local-note"><LocateFixed size={14} /> Demo Store <span>Ready when you are</span></div>
  </>;
  else if (path === '/new') content = <><div className="page-intro"><span className="eyebrow">Make room for a smoother shop</span><h1>Create new list</h1><p>A few ways to get your groceries together.</p></div><div className="tile-grid"><Tile title="Create List" text="Create new shopping list" color="green" icon={Plus} onClick={newList} /><Tile title="Import" text="Import a list from your notes" color="cyan" icon={Download} onClick={() => { setPaste(SEED_NAMES.join('\n')); go('/new/import'); }} /></div><section className="scan-card lavender"><ScanLine size={42} strokeWidth={1.4} /><h2>Scan a paper list</h2><p>Take a photo of your list.</p><Action color="purple" onClick={() => { setScanPhase('idle'); go('/new/scan'); }}><Camera size={18} /> Open camera</Action></section></>;
  else if (path === '/new/import') content = <><div className="page-intro"><span className="eyebrow">From notes to aisles</span><h1>Import your list</h1><p>We’ll take care of the store order.</p></div><label className="field-label" htmlFor="paste-list">Paste your list — one item per line</label><textarea id="paste-list" placeholder={'Milk\nApples\nBread\n…'} value={paste} onChange={e => setPaste(e.target.value)} rows={12} /><button className="text-button sample-button" onClick={() => setPaste(SEED_NAMES.join('\n'))}><List size={17} /> Use sample list <span>16 items</span></button><div className="info-note"><CircleHelp size={18} /><p>Known groceries find their aisles automatically. You can choose an aisle for anything new.</p></div></>;
  else if (path === '/new/scan') content = <><div className="page-intro"><span className="eyebrow">Paper plans, meet store order</span><h1>Scan a paper list</h1><p>Take a photo, then review your items.</p></div>{scanPhase === 'idle' ? <><label className="upload-card" htmlFor="scan-photo"><span className="upload-icon"><Camera size={36} /></span><strong>Open camera or choose a photo</strong><span>Keep the whole list in the frame.</span><input id="scan-photo" type="file" accept="image/*" capture="environment" onChange={e => { if (e.target.files?.length) { setScanPhase('reading'); window.setTimeout(() => { setPaste(SEED_NAMES.join('\n')); setScanPhase('ready'); }, 1500); } }} /></label><div className="info-note"><ScanLine size={20} /><p>Prototype demo: scanning uses the sample shopping list. Your photo stays on this device.</p></div><button className="text-button" onClick={() => { setPaste(SEED_NAMES.join('\n')); setScanPhase('ready'); }}>Use sample photo result</button></> : scanPhase === 'reading' ? <div className="scan-reading" role="status"><ScanLine size={60} /><h2>Reading your list…</h2><p>Getting your groceries together.</p></div> : <><div className="recognized"><CheckCircle2 size={20} /><strong>16 items recognized</strong><span>Simulated scan</span></div><label htmlFor="scan-result" className="field-label">Review and edit your items</label><textarea id="scan-result" value={paste} onChange={e => setPaste(e.target.value)} rows={13} /></>}</>;
  else if (path === '/list/weekly/edit') content = <><div className="page-intro"><span className="eyebrow">Make it yours</span><h1>{state.items.length ? 'Edit your list' : 'New list'}</h1><p>A blank shopping list, ready for your items.</p></div><label htmlFor="list-name" className="field-label">List name</label><input id="list-name" className="name-input" value={state.listName} maxLength={60} onChange={e => update(s => ({ ...s, listName: e.target.value }))} />{(editorOpen || state.items.length > 0) && <div className="add-section"><form className="add-field" onSubmit={e => { e.preventDefault(); add(addText); }}><input autoFocus placeholder="Add a grocery item" aria-label="Add a grocery item" value={addText} onChange={e => setAddText(e.target.value)} /><button aria-label="Add item" type="submit" disabled={!addText.trim()}><Plus size={22} /></button></form>{addText && <div className="suggestions">{CATALOG.filter(c => normalize(c.name).includes(normalize(addText))).slice(0, 5).map(c => <button key={c.name} onClick={() => addKnown(c.name)}><span>{c.name}</span><strong>Aisle {stopById(c.stopId).label}</strong></button>)}</div>}</div>}{state.items.length ? <div className="item-list">{state.items.map(i => row(i, 'edit'))}</div> : <div className="empty-state"><List size={52} strokeWidth={1.2} /><h2>A fresh start.</h2><p>What’s on your grocery list?</p></div>}</>;
  else if (path === '/list/weekly') content = <><SearchField value={search} onChange={setSearch} /><Banner total={stats.total} /><div className="list-meta"><span>{state.listName || 'Your shopping list'}</span><button className="text-button" onClick={() => { setEditorOpen(true); go('/list/weekly/edit'); }}><SquarePen size={16} /> Edit</button></div><p className="helper">Just as you wrote it. Begin your trip to sort by aisle.</p><div className="item-list">{filtered(state.items).map(i => row(i, 'pre'))}</div>{!state.items.length && <div className="empty-state"><List size={42} /><h2>Your list is ready for ideas.</h2><p>Add at least one item.</p><Action color="purple" onClick={() => { setEditorOpen(true); go('/list/weekly/edit'); }}>Add items</Action></div>}</>;
  else if (path === '/map' || path === '/trip/preview') content = <><section className="page-card yellowPale"><div><span className="eyebrow">Demo Store</span><h1>{path === '/map' ? 'Store Layout' : 'Route preview'}</h1><p>{path === '/map' ? 'Get to know your store.' : `${routeInfo.length} stops. One smooth shop.`}</p></div><MapIcon size={32} strokeWidth={1.5} /></section><StoreMap items={state.items} route={path === '/trip/preview'} onJump={id => showToast(`${stopById(id).name} · Aisle ${stopById(id).label}${state.items.some(i => i.stopId === id) ? '' : ' — nothing on your list'}`)} />{path === '/trip/preview' && <div className="route-stops" aria-label="Your route">{routeInfo.map((s,i) => <span key={s.id}>{i > 0 && <ChevronRight size={12} />}{s.name}</span>)}</div>}<div className="section-heading"><h2>Shopping list</h2><span>{stats.total} items</span></div><div className="item-list">{orderedItems(state.items).map(i => row(i, 'layout'))}</div></>;
  else if (stopMatch) content = <><SearchField value={search} onChange={setSearch} />{search ? <><div className="section-heading"><h2>Across your list</h2><span>{queryResults.length} results</span></div>{queryResults.map(i => <button className="search-result" key={i.id} onClick={() => jump(i.stopId, mapView)}><span>{i.name}<small>{stopById(i.stopId).name}</small></span><strong>Aisle {stopById(i.stopId).label}</strong><ArrowRight size={18} /></button>)}{!queryResults.length && <Action color="green" onClick={() => add(search)}><Plus size={18} /> Add “{search}”</Action>}</> : <><StatusCard stop={currentStop} {...stats} />{mapView && <StoreMap items={state.items} current={currentId} route visited={state.trip?.visitedStopIds} onJump={id => jump(id, true, true)} />}<div className="section-heading"><h2>{mapView ? 'Shopping list' : 'Pick up here'}</h2><span>{state.items.filter(i => i.stopId === currentId && i.status === 'collected').length}/{state.items.filter(i => i.stopId === currentId).length} in this aisle</span></div><div className="item-list">{state.items.filter(i => i.stopId === currentId).map(i => row(i, 'trip'))}</div>{!state.items.some(i => i.stopId === currentId) && <p className="helper">Nothing on your list here. Head to the next aisle.</p>}{state.items.some(i => i.stopId === currentId) && state.items.filter(i => i.stopId === currentId).every(i => i.status === 'collected') && <div className="aisle-complete" role="status"><CheckCheck size={18} /> This aisle is in the bag.</div>}<p className="trip-helper"><CheckCircle2 size={15} /> Tap an item to check it off. You set the pace.</p></>}</>;
  else if (path === '/trip/list') content = <><SearchField value={search} onChange={setSearch} /><Banner total={stats.total} /><div className="list-meta"><span>In store walking order</span><strong>{stats.collected}/{stats.total} collected</strong></div><div className="item-list">{filtered(orderedItems(state.items)).map(i => row(i, 'full'))}</div>{search && !queryResults.length && <Action color="green" onClick={() => add(search)}><Plus size={18} /> Add “{search}”</Action>}<form className="add-field mid-trip" onSubmit={e => { e.preventDefault(); add(addText); }}><input placeholder="Forgot something? Add an item" aria-label="Add an item mid-trip" value={addText} onChange={e => setAddText(e.target.value)} /><button type="submit" aria-label="Add item" disabled={!addText.trim()}><Plus size={22} /></button></form><div className="section-heading"><h2>Manage items</h2><span>Remove with Undo</span></div><div className="manage-items">{filtered(state.items).map(i => <div key={i.id}><span>{i.name}</span><button onClick={() => remove(i)} aria-label={`Remove ${i.name}`}><X size={16} /> Remove</button></div>)}</div></>;
  else if (path === '/trip/review') content = <><StatusCard {...stats} review /><div className="review-intro"><h2>One last look.</h2><p>{stats.collected === stats.total ? 'Everything on your list is in the bag.' : 'A little check now saves a trip back later.'}</p></div><div className="section-heading"><h2>Still on your list</h2><span>{missing.length} items</span></div>{missing.length ? <div className="item-list">{missing.map(i => row(i, 'review'))}</div> : <div className="quiet-success"><CheckCircle2 size={21} /> Nothing left to find.</div>}{outOfStock.length > 0 && <><div className="section-heading"><h2>Out of stock</h2><span>{outOfStock.length}</span></div><div className="item-list">{outOfStock.map(i => row(i, 'review'))}</div></>}<div className="review-tally"><ShoppingCart size={20} /><span><strong>{stats.collected} items collected</strong><small>{stats.total - stats.collected} remaining · Demo Store</small></span></div></>;
  else if (path === '/trip/missing') content = <><section className="page-card yellowPale"><div><span className="eyebrow">Not found</span><h1>Missing items</h1><p>Let’s put things in the right place.</p></div><span className="standalone-badge">{missing.length + outOfStock.length}</span></section><div className="item-list">{[...missing, ...outOfStock].map(i => row(i, 'missing'))}</div>{chosenMissing ? <div className="inline-location"><div className="selected-item"><Package size={19} /><strong>{chosenMissing.name}</strong><span>Aisle {stopById(chosenMissing.stopId).label}</span></div><LocationPicker onChoose={id => correct(chosenMissing, id)} onNotFound={() => mark(chosenMissing, 'not_found')} /></div> : <div className="quiet-success"><CheckCircle2 /> All your items are accounted for.</div>}</>;
  else if (path === '/trip/done') content = <><div className="completion-icon"><Check size={44} strokeWidth={2.5} /></div><div className="completion-title"><span className="eyebrow">Trip complete</span><h1>That’s a wrap.</h1><p>Less wandering. More time for you.</p></div><section className="completion-summary lavender"><span>Items collected</span><strong>{stats.collected}<span>/{stats.total}</span></strong><p>at Demo Store</p></section>{outOfStock.length > 0 && <div className="summary-block"><h2>Out of stock</h2><p>{outOfStock.map(i => i.name).join(', ')}</p></div>}{stats.collected < stats.total && <><div className="summary-block"><h2>For another day</h2><p>{missing.map(i => i.name).join(', ') || 'Your out-of-stock items'}</p></div><label className="toggle-setting"><span>Keep unfound items on my list for next time</span><input type="checkbox" checked={state.keepUnfound} onChange={e => update(s => ({ ...s, keepUnfound: e.target.checked }))} /><span className="toggle-track" aria-hidden="true" /></label></>}</>;
  else if (path === '/stores') content = <><div className="page-intro"><span className="eyebrow">A familiar place to shop</span><h1>Store Locator</h1><p>Your store. Your saved shortcuts.</p></div><SearchField value={search} onChange={setSearch} placeholder="Search stores" />{['Demo Store', 'Neighborhood Market', 'City Grocer'].filter(n => n.toLowerCase().includes(search.toLowerCase())).map((n,i) => <div key={n} className={`store-card ${n === 'Demo Store' ? 'selected-store' : 'coming-soon'}`}><span className="store-icon"><MapPin size={25} /></span><div><h2>{n}</h2><p>{n === 'Demo Store' ? 'Layout verified' : 'Coming soon'}</p>{n === 'Demo Store' && <small>Corrections saved here: {Object.keys(state.corrections[state.activeStore] ?? {}).length}</small>}</div>{n === 'Demo Store' ? <CheckCircle2 size={22} /> : <span className="soon-pill">Soon</span>}<span className="sr-only">{i === 0 && n === 'Demo Store' ? 'Selected store' : 'Unavailable'}</span></div>)}<div className="info-note"><MapPin size={19} /><p>Location corrections are saved for Demo Store only. They stay on this device.</p></div></>;
  else if (path === '/lists') content = <><div className="page-intro"><span className="eyebrow">Ready for the next run</span><h1>My Lists</h1><p>A good trip starts right here.</p></div><section className="saved-list-card"><span className="list-card-icon"><List size={29} /></span><h2>{state.listName || 'Your shopping list'}</h2><p>{stats.total} items · Demo Store</p>{activeTrip && <span className="in-progress">Trip in progress · {stats.collected}/{stats.total}</span>}<div className="saved-list-actions"><Action color="ink" forward onClick={() => activeTrip ? jump(state.trip!.currentStopId) : go('/list/weekly')}>{activeTrip ? 'Resume trip' : 'View list'}</Action><button className="edit-list-button" aria-label="Edit saved list" onClick={() => { setEditorOpen(true); go(activeTrip ? '/trip/list' : '/list/weekly/edit'); }}><SquarePen size={20} /></button></div></section><Action color="purple" onClick={() => go('/new')}><Plus size={20} /> New list</Action></>;
  else content = <div className="empty-state"><MapIcon size={44} /><h1>Let’s get you back.</h1><p>This page isn’t on the route.</p><Action onClick={() => go(activeTrip ? '/trip/review' : '/')}>Back to {activeTrip ? 'your trip' : 'home'}</Action></div>;

  const nav = () => {
    if (path === '/trip/done') return null;
    if (path === '/new' || path.startsWith('/new/') || path.endsWith('/edit')) return <nav className="bottom-nav single" aria-label="Main navigation"><button onClick={() => go('/')}><Home size={21} /><span>Home</span></button></nav>;
    if (isTrip) return <nav className="bottom-nav" aria-label="Trip navigation">{stopMatch && <button onClick={skip}><ChevronsRight size={21} /><span>Skip</span></button>}<button className={mapView ? 'active' : ''} aria-current={mapView ? 'page' : undefined} onClick={() => jump(currentId, true)}><MapIcon size={21} /><span>Map</span></button><button className={!mapView && (stopMatch || path === '/trip/list') ? 'active' : ''} aria-current={!mapView && stopMatch ? 'page' : undefined} onClick={() => jump(currentId, false)}><List size={21} /><span>Aisle view</span></button></nav>;
    return <nav className="bottom-nav" aria-label="Main navigation"><button className={path === '/map' || path === '/trip/preview' ? 'active' : ''} aria-current={path === '/map' ? 'page' : undefined} onClick={() => go('/map')}><MapIcon size={21} /><span>Map</span></button><button className={path === '/list/weekly' || path === '/lists' ? 'active' : ''} aria-current={path === '/list/weekly' || path === '/lists' ? 'page' : undefined} onClick={() => go('/list/weekly')}><List size={21} /><span>List</span></button></nav>;
  };
  const footerActions = () => {
    if (path === '/new/import') return <Action color="purple" onClick={() => importNames(paste)} disabled={!paste.trim()} forward>Import list</Action>;
    if (path === '/new/scan' && scanPhase === 'ready') return <Action color="purple" onClick={() => importNames(paste)} forward>Use this list</Action>;
    if (path.endsWith('/edit')) return <Action color="purple" onClick={() => state.items.length ? go('/list/weekly') : loadSample()}>{state.items.length ? 'Save list' : 'Create new list'}{!state.items.length && <Plus size={19} />}</Action>;
    if (path === '/list/weekly' || path === '/trip/preview' || path === '/map') return <>{!state.items.length && <p className="disabled-hint">Add at least one item.</p>}<Action forward disabled={!state.items.length} onClick={() => path === '/map' ? (update(s => ({ ...s, trip: { phase: 'preview', currentStopId: activeRoute(s.items)[0] ?? 'produce', visitedStopIds: [], lastView: 'aisle' } })), go('/trip/preview')) : begin()}>{path === '/map' ? 'Create route' : 'Begin trip'}</Action></>;
    if (stopMatch) {
      const nextItems = next ? state.items.filter(i => i.stopId === next && (i.status === 'pending' || i.status === 'deferred')) : [];
      const laterOnly = !state.items.some(i => i.status === 'pending' && i.stopId !== currentId) && !!next && nextItems.every(i => i.status === 'deferred');
      const remainingHere = state.items.some(i => i.stopId === currentId && i.status === 'pending');
      return <>{!mapView && <Action color="green" onClick={() => go('/trip/list')}><List size={18} /> View full list</Action>}{next && <button className={`next-stop ${laterOnly ? 'revisit' : ''}`} onClick={() => { update(s => ({ ...s, trip: s.trip ? { ...s.trip, visitedStopIds: [...new Set([...s.trip.visitedStopIds, currentId])] } : null, items: s.items.map(i => i.stopId === next && i.status === 'deferred' ? { ...i, status: 'pending' } : i) })); jump(next, mapView); }}><span><strong>{laterOnly ? 'REVISIT' : 'NEXT'}: Aisle {stopById(next).label}</strong><small>{nextItems.slice(0,2).map(i => i.name).join(', ')}{nextItems.length > 2 ? ` +${nextItems.length-2}` : ''}</small></span><ArrowRight size={21} /></button>}<Action color="purple" onClick={review}>{(!next || laterOnly) && !remainingHere ? 'All done!' : 'End trip'}</Action></>;
    }
    if (path === '/trip/list') return <Action color="purple" onClick={review}>End trip</Action>;
    if (path === '/trip/review') { const n = stats.total - stats.collected; return <><Action color="green" onClick={returnToMap}><MapIcon size={18} /> Return to map</Action><Action color="cyan" onClick={finish}>{n === 0 ? 'Finish trip' : n === 1 ? `Finish without ${[...missing, ...outOfStock][0]?.name}` : `Finish without ${n} items`}</Action></>; }
    if (path === '/trip/missing') return <Action color="purple" onClick={review}>Back to trip review</Action>;
    if (path === '/trip/done') return <Action color="ink" forward onClick={finishHome}>Back to home</Action>;
    return null;
  };

  return <div className={`workspace ${demo ? 'demo-workspace' : ''} ${recording ? 'recording' : ''}`}>
    {!demo && <div className="desktop-brand" aria-hidden="true"><span>LISTED & LOADED</span><span>A little less aisle.<br />A little more life.</span><span>THE SMARTER GROCERY RUN.</span></div>}
    <div className="phone-shell" onPointerDown={e => { if (!recording) return; const r = e.currentTarget.getBoundingClientRect(); setRipple({ x: e.clientX-r.left, y: e.clientY-r.top, key: Date.now() }); }}>
      <div className="phone-status" aria-hidden="true"><span>9:41</span><div><span className="signal-bars">▂▄▆</span><span>◒</span><span className="battery" /></div></div>
      <header className="app-header">{path !== '/' ? <button className="back-button" aria-label="Go back" onClick={back}><ArrowLeft size={22} /></button> : <span className="brand-mark"><ShoppingCart size={21} strokeWidth={1.8} /></span>}<button className="wordmark" onClick={goHome} aria-label="Listed & Loaded home">{path !== '/' && <span className="brand-mark small"><ShoppingCart size={16} /></span>}Listed <span>&</span> Loaded</button><span className="header-pill">{isTrip ? 'IN STORE' : 'LET’S SHOP'}</span></header>
      <main ref={mainRef} className={`screen-content ${path === '/' ? 'home-screen' : ''}`} id="main" tabIndex={-1} aria-label={`${screenTitle} screen`}>{content}</main>
      <footer className="app-footer"><div className="pinned-actions">{footerActions()}</div>{nav()}</footer>
      {toast && <div className="toast" role="status" key={toast.id}><span>{toast.message}</span>{toast.undo && <button onClick={() => { toast.undo?.(); setToast(null); }}>Undo</button>}<button className="toast-close" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div>}
      {callouts && isTrip && <div className="heuristic-callout"><span>H{path === '/trip/review' ? '3' : mapView ? '1' : '2'}</span>{path === '/trip/review' ? 'Handling mistakes' : mapView ? 'Store-layout match' : 'Progress at a glance'}</div>}
      {ripple && <span key={ripple.key} className="tap-ripple" style={{ left: ripple.x, top: ripple.y }} onAnimationEnd={() => setRipple(null)} />}
      <dialog ref={dialogRef} className="bottom-sheet" onKeyDown={e => {
        if (e.key !== 'Tab') return;
        const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, textarea, [tabindex="0"]'));
        const first = controls[0]; const last = controls.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }} onCancel={e => { e.preventDefault(); setSheet(null); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) setSheet(null); } }} aria-labelledby="sheet-title">
        <div className="sheet-handle" /><button className="sheet-close" aria-label="Close dialog" onClick={() => setSheet(null)}><X size={21} /></button>
        {sheet?.type === 'assign' ? <><h2 id="sheet-title">Which aisle?</h2><p className="sheet-subtitle">Choose a spot for <strong>{sheet.names[0]}</strong>.</p><LocationPicker title="Which aisle?" subtitle="This item will follow your store’s walking order." onChoose={assign} /></> : sheetItem && <>{sheet?.type === 'missing' ? <><span className="sheet-icon"><CircleHelp size={25} /></span><h2 id="sheet-title">Can't find {sheetItem.name}?</h2><p className="sheet-subtitle">Expected in Aisle {stopById(sheetItem.stopId).label}{!sheetItem.locationVerified ? ' · Location unverified' : ''}</p><div className="sheet-options"><button onClick={() => setSheet({ type: 'where', itemId: sheetItem.id })}><MapPin size={23} /><span><strong>Found it somewhere else</strong><small>Save the right aisle for next time</small></span><ChevronRight size={19} /></button><button onClick={() => mark(sheetItem, 'out_of_stock')}><Package size={23} /><span><strong>Out of stock</strong><small>Keep it separate in your trip review</small></span><ChevronRight size={19} /></button><button onClick={() => mark(sheetItem, 'deferred')}><ChevronsRight size={23} /><span><strong>Keep for later</strong><small>Move it to the end of your route</small></span><ChevronRight size={19} /></button></div></> : <><h2 id="sheet-title">Where was {sheetItem.name}?</h2><LocationPicker onChoose={id => correct(sheetItem, id)} onNotFound={() => mark(sheetItem, 'not_found')} /></>}</>}
      </dialog>
    </div>
    {demo && <aside className="presenter-panel"><div className="presenter-heading"><span className="presenter-icon"><Route size={25} /></span><span>Listed & Loaded<small>PROTOTYPE CONTROL ROOM</small></span></div><h1>A smoother shop,<br />one beat at a time.</h1><p className="presenter-description">Your walkthrough tools live here.<br />The phone stays ready for its close-up.</p><div className="presenter-section"><div className="panel-section-title"><h2>Demo essentials</h2><span>LOCAL ONLY</span></div><button onClick={reset}><RotateCcw size={18} /><span>Reset demo</span><kbd>R</kbd></button><button onClick={() => loadSample()}><List size={18} /><span>Load sample list</span><small>16 items</small></button><button onClick={startAuto}>{autoplay ? <Pause size={18} /> : <Play size={18} />}<span>{autoplay ? 'Pause autoplay' : 'Autoplay trip'}</span><small>1.2s / item</small></button></div><div className="presenter-section"><div className="panel-section-title"><h2>Golden path</h2><span>{beat}/10</span></div><div className="beat-controls"><button aria-label="Previous demo beat" onClick={() => presentBeat(beat-1)} disabled={beat === 0}><ArrowLeft size={19} /><kbd>[</kbd></button><span>{['Home', 'Import a sample list', 'The unordered list', 'Preview the route', 'One-tap check-off', 'Onto the next aisle', 'Dairy essentials', 'The optional map', 'Tahini: keep for later', 'The last stop', 'Review: 15 of 16'][beat]}</span><button aria-label="Next demo beat" onClick={() => presentBeat(beat+1)} disabled={beat === 10}><kbd>]</kbd><ArrowRight size={19} /></button></div><label className="jump-label" htmlFor="jump-screen">Jump to a screen</label><select id="jump-screen" value="" onChange={e => { if (e.target.value === 'sheet') { demoJump('/trip/stop/cereal'); window.setTimeout(() => { const i = currentRef.current.items.find(i => i.name === 'Tahini')!; setSheet({ type: 'missing', itemId: i.id }); }, 50); } else demoJump(e.target.value); }}><option value="" disabled>Choose a trip-ready screen…</option>{[['/', 'S01 · Home'], ['/new', 'S02 · Create list'], ['/list/weekly/edit', 'S03 · List editor'], ['/new/import', 'S04 · Import'], ['/new/scan', 'S05 · Scan'], ['/list/weekly', 'S06 · Shopping list'], ['/map', 'S07 · Store layout'], ['/trip/preview', 'S08 · Route preview'], ...STOPS.slice(0,9).map(s => [`/trip/stop/${s.id}`, `S09 · Aisle view — ${s.name}`]), ['/trip/stop/produce/map', 'S10 · Aisle map'], ['/trip/list', 'S11 · Full list'], ['sheet', 'S12 · Can’t find sheet'], ['/trip/missing', 'S13 · Missing items'], ['/trip/review', 'S14 · Trip review — 15/16'], ['/trip/done', 'S15 · Trip complete'], ['/stores', 'S16 · Store Locator'], ['/lists', 'S17 · My Lists']].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div><div className="presenter-section"><label className="panel-toggle"><span>Heuristic callouts</span><input type="checkbox" checked={callouts} onChange={e => setCallouts(e.target.checked)} /></label>{logging && <button onClick={exportLog}><Upload size={18} /><span>Export session log</span><small>{state.events.length} events</small></button>}<a className="recording-link" href={`${window.location.pathname}?demo=1&frame=iphone${logging ? '&log=1' : ''}${window.location.hash}`}>390 × 844 recording frame <ArrowRight size={16} /></a></div><div className="presenter-foot"><span className="status-dot" /> No accounts. No backend. All on this device.</div></aside>}
    {logging && !demo && <button className="export-floating" onClick={exportLog}>Export local session log</button>}
  </div>;
}
