import { useId } from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Item, WALK_ORDER, activeRoute, stopById } from './model';
import { MAP_ANCHORS, MAP_BLOCKS, lanePath, pathData, upcomingMapStops } from './mapGeometry';

export default function StoreMap({ items, current, route = false, onJump }: { items: Item[]; current?: string; route?: boolean; onJump: (id: string) => void; visited?: string[] }) {
  const markerId = useId().replace(/:/g, '');
  const active = activeRoute(items);
  // During a trip the map shows one fixed, predetermined route (every aisle on the list, in walking order).
  // Stop numbers never change; the green marker moves 1 → 2 → 3 … as you press NEXT.
  const tripStops = current ? WALK_ORDER.filter(id => id === current || items.some(i => i.stopId === id)) : [];
  const upcoming = current ? tripStops : upcomingMapStops(items);
  const currentIndex = current ? tripStops.indexOf(current) : -1;
  const sequence = ['entrance', ...upcoming, 'checkout'];
  // Leg i ends at sequence[i + 1]; legs up to and including the one into the current stop are already walked.
  const legs = sequence.slice(1).map((id,i) => ({ id, done: current ? i <= currentIndex : false, points: lanePath(sequence[i], id) }));
  const stopProps = (id: string) => ({
    role: 'button', tabIndex: 0,
    'aria-label': `Aisle ${stopById(id).label}, ${stopById(id).name}${active.includes(id) ? ', items remaining' : ', no remaining items'}`,
    onClick: () => onJump(id),
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onJump(id); } },
  });
  return <div className={`map-card ${route ? 'has-route' : ''}`}>
    <div className="map-caption"><span>Demo Store</span><span>{route ? `${upcoming.length} shopping stops` : 'Tap an aisle to explore'}</span></div>
    <svg viewBox="0 0 360 338" className="store-map" role="group" aria-label="Demo Store map. Tap an aisle to view its items.">
      <defs><marker id={markerId} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 2 2 L 7 5 L 2 8" fill="none" stroke="var(--purple)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></marker></defs>
      <rect x="3" y="6" width="354" height="326" rx="18" fill="#FAFBF7" stroke="#EAEEE3" />
      {MAP_BLOCKS.map(b => {
        const stop = stopById(b.id), service = b.id === 'meat' || b.id === 'bakery', produce = b.id === 'produce';
        const fill = produce ? 'var(--green)' : b.id === 'meat' ? 'var(--lavender)' : b.id === 'bakery' ? 'var(--yellow-pale)' : b.id === 'frozen' || b.id === 'aisle4f' ? '#CCF9FA' : 'var(--cell)';
        return <g key={b.id} {...stopProps(b.id)} className={`map-target ${current === b.id ? 'current-cell' : ''}`}>
          <rect x={b.x} y={b.y} width={b.width} height={b.height} rx={service ? 13 : 10} fill={fill} stroke={current === b.id ? 'var(--purple)' : '#E1E6D8'} strokeWidth={current === b.id ? 2 : 1} />
          {service ? <><text x={b.x+b.width/2} y={b.y+20} className="map-department">{b.id === 'meat' ? 'Meat shop' : 'Bakery'}</text><text x={b.x+b.width/2} y={b.y+37} className="map-aisle">{stop.label}</text></>
            : produce ? <><path d="M32 190q-8-20 17-23 8 21-17 23m0 0 15-17" fill="none" stroke="var(--ink)" strokeWidth="1.7" /><text x="41" y="212" className="map-produce">Produce</text><text x="41" y="233" className="map-aisle">9L</text></>
            : <><text x={b.x+b.width/2} y={b.y+39} className="map-aisle">{stop.label}</text>{(b.id === 'frozen' || b.id === 'aisle4f') && <path d={`M${b.x+22} ${b.y+49}v14m-6-11 12 8m-12 0 12-8`} fill="none" stroke="#285C60" strokeWidth="1.4" strokeLinecap="round" />}{b.id === 'dairy' && <path d={`M${b.x+18} ${b.y+50}h8v13h-8z m1 0v-4h6v4`} fill="none" stroke="var(--ink)" strokeWidth="1.4" />}</>}
          {!route && active.includes(b.id) && <circle cx={b.x+b.width-8} cy={b.y+9} r="3" fill="var(--purple)" />}
        </g>;
      })}
      {route && <g fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
        {legs.map((leg,i) => <g key={`${leg.id}-${i}`}><path d={pathData(leg.points)} stroke="#FAFBF7" strokeWidth="7" /><path className={`route-leg ${leg.done ? 'is-done' : ''}`} data-from={sequence[i]} data-to={leg.id} d={pathData(leg.points)} stroke={leg.done ? '#B894BD' : 'var(--purple)'} strokeWidth={leg.done ? 2 : 2.5} strokeDasharray={leg.done ? undefined : '4 5'} markerEnd={leg.id === 'checkout' ? `url(#${markerId})` : undefined} /></g>)}
      </g>}
      {route && upcoming.map((id,i) => { const p = MAP_ANCHORS[id]; const now = id === current; const passed = current ? i < currentIndex : false; return <g key={id} pointerEvents="none" className="route-stop-marker" data-stop={id}>
        <circle cx={p.x} cy={p.y} r={now ? 10 : 8} fill={now ? 'var(--green)' : passed ? '#B894BD' : 'var(--purple)'} stroke="#FAFBF7" strokeWidth="2" />
        <text x={p.x} y={p.y+4} className={`map-step ${now ? 'is-current' : ''}`}>{i+1}</text>
      </g>; })}
      {!route && <><path d="M80 326v-12m-4 4 4-4 4 4 M346 314v12m-4-4 4 4 4-4" fill="none" stroke="#69745C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></>}
    </svg>
    <div className="map-gates"><span><ArrowUpRight size={15} /> Entrance</span><span>Checkout <ArrowDownLeft size={15} /></span></div>
    <div className="map-legend">{route ? <><span><i className="legend-step">1</i> Walking order</span>{current ? <span><i className="legend-dot" /> Current stop</span> : <span className="legend-route"><i /> Follow the dotted line</span>}</> : <><span><i className="legend-pin" /> Items to collect</span><span>Aisle numbers match your list</span></>}</div>
    {current && <p className="map-position-note">The dot marks your selected stop, not live location.</p>}
    <ol className="sr-only" aria-label="Stops in walking order">{upcoming.map(id => <li key={id}>{stopById(id).name}, Aisle {stopById(id).label}, {items.filter(i => i.stopId === id && (i.status === 'pending' || i.status === 'deferred')).length} remaining</li>)}</ol>
  </div>;
}
