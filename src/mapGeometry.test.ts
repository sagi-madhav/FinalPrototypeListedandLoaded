import { describe, it, expect } from 'vitest';
import { MAP_ANCHORS, MAP_BLOCKS, crossesBlock, lanePath, upcomingMapStops } from './mapGeometry';
import { WALK_ORDER, seedState } from './model';

describe('map lane geometry', () => {
  it('gives every physical stop a unique route access point', () => {
    expect(new Set(Object.values(MAP_ANCHORS).map(p => `${p.x},${p.y}`)).size).toBe(Object.keys(MAP_ANCHORS).length);
  });
  it('draws every possible stop-to-stop leg in walkable lanes, never through shelves', () => {
    for (const from of Object.keys(MAP_ANCHORS)) for (const to of Object.keys(MAP_ANCHORS)) {
      const points = lanePath(from,to);
      expect(points[0]).toEqual(MAP_ANCHORS[from]); expect(points.at(-1)).toEqual(MAP_ANCHORS[to]);
      points.slice(1).forEach((p,i) => {
        expect(points[i].x === p.x || points[i].y === p.y).toBe(true);
        expect(MAP_BLOCKS.some(b => crossesBlock(points[i],p,b)), `${from} → ${to} crosses a fixture`).toBe(false);
      });
    }
  });
  it('keeps the golden path continuous from entrance through all nine stops to checkout', () => {
    const ids = ['entrance', ...WALK_ORDER.slice(0,9), 'checkout'];
    const drawn = ids.slice(1).flatMap((id,i) => lanePath(ids[i],id));
    expect(drawn[0]).toEqual(MAP_ANCHORS.entrance); expect(drawn.at(-1)).toEqual(MAP_ANCHORS.checkout);
    for (const id of ids) expect(drawn).toContainEqual(MAP_ANCHORS[id]);
    expect(MAP_ANCHORS.chips).not.toEqual(MAP_ANCHORS.italian);
    expect(MAP_ANCHORS.cereal).not.toEqual(MAP_ANCHORS.softdrinks);
  });
  it('starts at the selected stop, rotates pending stops, then requeues deferred stops', () => {
    const items = seedState().items.map(i => ({ ...i, status: i.stopId === 'meat' ? 'deferred' as const : i.stopId === 'frozen' ? 'collected' as const : i.status }));
    expect(upcomingMapStops(items,'dairy')).toEqual(['dairy','chips','italian','bakery','cereal','softdrinks','produce','meat']);
  });
});
