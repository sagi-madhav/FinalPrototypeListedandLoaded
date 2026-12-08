import { activeRoute, WALK_ORDER, type Item } from './model';

export interface Point { x: number; y: number }
export interface MapBlock { id: string; x: number; y: number; width: number; height: number }
export const MAP_BLOCKS: MapBlock[] = [
  { id: 'produce', x: 12, y: 106, width: 58, height: 196 },
  { id: 'meat', x: 90, y: 18, width: 112, height: 48 },
  { id: 'bakery', x: 216, y: 18, width: 126, height: 48 },
  ...['frozen', 'aisle4f', 'italian', 'cereal', 'aisle6'].map((id, col) => ({ id, x: 90 + col * 52, y: 106, width: 44, height: 76 })),
  ...['aisle5', 'dairy', 'chips', 'softdrinks', 'aisle1'].map((id, col) => ({ id, x: 90 + col * 52, y: 226, width: 44, height: 76 })),
];
export const MAP_ANCHORS: Record<string, Point> = {
  entrance: { x: 80, y: 326 }, produce: { x: 80, y: 260 }, meat: { x: 138, y: 82 },
  frozen: { x: 112, y: 194 }, dairy: { x: 164, y: 214 }, chips: { x: 216, y: 214 },
  italian: { x: 216, y: 194 }, bakery: { x: 268, y: 82 }, cereal: { x: 268, y: 194 },
  softdrinks: { x: 268, y: 214 }, aisle1: { x: 320, y: 214 }, aisle5: { x: 112, y: 214 },
  aisle6: { x: 320, y: 194 }, aisle4f: { x: 164, y: 194 }, checkout: { x: 346, y: 326 },
};
const p = (x: number, y: number): Point => ({ x, y });
// Deliberately hard-coded for the prototype's nine-stop walkthrough.
const DEMO_LEGS: Record<string, Point[]> = {
  'entrance:produce': [p(80,326), p(80,260)],
  'produce:meat': [p(80,260), p(80,82), p(138,82)],
  'meat:frozen': [p(138,82), p(138,194), p(112,194)],
  'frozen:dairy': [p(112,194), p(112,214), p(164,214)],
  'dairy:chips': [p(164,214), p(216,214)],
  'chips:italian': [p(216,214), p(216,194)],
  'italian:bakery': [p(216,194), p(242,194), p(242,82), p(268,82)],
  'bakery:cereal': [p(268,82), p(294,82), p(294,194), p(268,194)],
  'cereal:softdrinks': [p(268,194), p(268,214)],
  'softdrinks:checkout': [p(268,214), p(346,214), p(346,326)],
};
export function crossesBlock(a: Point, b: Point, block: MapBlock) {
  if (a.x === b.x) return a.x > block.x && a.x < block.x + block.width && Math.max(a.y,b.y) > block.y && Math.min(a.y,b.y) < block.y + block.height;
  if (a.y === b.y) return a.y > block.y && a.y < block.y + block.height && Math.max(a.x,b.x) > block.x && Math.min(a.x,b.x) < block.x + block.width;
  return true;
}
export function isWalkable(a: Point, b: Point) { return !MAP_BLOCKS.some(block => crossesBlock(a,b,block)); }
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
function simplify(points: Point[]): Point[] {
  return points.filter((p,i) => i === 0 || i === points.length-1 || !((points[i-1].x === p.x && p.x === points[i+1].x) || (points[i-1].y === p.y && p.y === points[i+1].y)));
}
export function lanePath(from: string, to: string): Point[] {
  const start = MAP_ANCHORS[from], end = MAP_ANCHORS[to];
  if (!start || !end) throw new Error(`Unknown map stop: ${from} / ${to}`);
  if (same(start,end)) return [start];
  if (DEMO_LEGS[`${from}:${to}`]) return DEMO_LEGS[`${from}:${to}`];
  // Skipping or selecting another aisle still uses only the fixed store lanes.
  const xs = [...new Set([80,138,190,242,294,346,start.x,end.x])].sort((a,b) => a-b);
  const ys = [...new Set([82,94,194,214,320,326,start.y,end.y])].sort((a,b) => a-b);
  const nodes = xs.flatMap(x => ys.map(y => p(x,y))).filter(p => !MAP_BLOCKS.some(b => p.x > b.x && p.x < b.x+b.width && p.y > b.y && p.y < b.y+b.height));
  const startIdx = nodes.findIndex(p => same(p,start)), endIdx = nodes.findIndex(p => same(p,end));
  const distances = nodes.map(() => Infinity), previous = nodes.map(() => -1), visited = new Set<number>();
  distances[startIdx] = 0;
  while (visited.size < nodes.length) {
    let index = -1;
    for (let i=0;i<nodes.length;i++) if (!visited.has(i) && (index === -1 || distances[i] < distances[index])) index = i;
    if (index === -1 || !Number.isFinite(distances[index])) break;
    if (index === endIdx) {
      const result: Point[] = []; for (let i=index;i !== -1;i=previous[i]) result.unshift(nodes[i]);
      return simplify(result);
    }
    visited.add(index);
    nodes.forEach((n,i) => {
      if (visited.has(i) || !isWalkable(nodes[index],n)) return;
      const distance = distances[index] + Math.abs(nodes[index].x-n.x) + Math.abs(nodes[index].y-n.y);
      if (distance < distances[i]) { distances[i] = distance; previous[i] = index; }
    });
  }
  throw new Error(`No walking lane between ${from} and ${to}`);
}
export const pathData = (points: Point[]) => points.map((p,i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
export function upcomingMapStops(items: Item[], current?: string): string[] {
  if (!current) return activeRoute(items);
  const rotate = (ids: string[]) => [...ids.filter(id => WALK_ORDER.indexOf(id) > WALK_ORDER.indexOf(current)), ...ids.filter(id => WALK_ORDER.indexOf(id) < WALK_ORDER.indexOf(current))];
  const pending = WALK_ORDER.filter(id => items.some(i => i.stopId === id && i.status === 'pending'));
  const deferred = WALK_ORDER.filter(id => !pending.includes(id) && items.some(i => i.stopId === id && i.status === 'deferred'));
  return [current, ...rotate(pending), ...rotate(deferred)];
}
