// Places Light label tags beside the form on screen. Tags sit in a column on
// the left or right of the form, level with what they point at, so they move
// only as their anchors move.
//
// Three rules keep them from jumping:
// - a tag only changes side once its anchor is well past the form's middle
//   (and keeps its side otherwise), so it never flickers between sides;
// - tags on a side keep a fixed order (the order of ZONES), and overlaps
//   are settled by sliding them apart just enough, which changes smoothly as
//   the anchors move, so two tags never swap places;
// - nothing depends on anything but the anchors, the form's centre and size,
//   and the sides chosen last time.

import { ZONE_NAMES, ZONES, type Zone } from "$lib/domain/zones";

export type Side = "left" | "right";

export interface ScreenLabel {
  zone: Zone;
  /** The spot on the drawing the label points at. */
  at: { x: number; y: number };
  /** Where the tag's centre goes. */
  tag: { x: number; y: number };
  side: Side;
}

/** Vertical room each tag needs. */
export const TAG_GAP = 30;
/** Room kept between a tag and the canvas edge. */
const EDGE = 6;

/**
 * Half a tag's width in CSS pixels: its name in 14px semibold text plus its
 * padding and border, rounded up so the tag never pokes off the canvas.
 */
export function tagHalfWidth(zone: Zone): number {
  return Math.ceil((ZONE_NAMES[zone].length * 8.4 + 26) / 2);
}

/** Half a tag's height in CSS pixels. */
export const TAG_HALF_HEIGHT = 14;
/** How far below its spot the Cast shadow's tag hangs. */
const CAST_DROP = 46;
/** The Cast shadow's tag keeps at least this far to its side of the middle. */
const CAST_INSET = 40;
/** How far past the form's middle an anchor must go before its tag swaps side. */
const SIDE_MARGIN = 0.45;

export function chooseSide(
  zone: Zone,
  x: number,
  centreX: number,
  radius: number,
  previous: Side | undefined,
): Side {
  const margin = radius * SIDE_MARGIN;
  if (x < centreX - margin) return "left";
  if (x > centreX + margin) return "right";
  if (previous) return previous;
  // A first guess for an anchor near the middle: the Cast shadow usually
  // stretches right in the opening view; the rest go by which side it's on.
  if (zone === "cast-shadow") return "right";
  return x < centreX ? "left" : "right";
}

/**
 * Positions as close as possible to `targets`, in the given order, each at
 * least `gap` below the one before. Changes smoothly as the targets change
 * (pool-adjacent-violators on the targets less their stacking offsets).
 */
export function stackApart(targets: number[], gap: number): number[] {
  const blocks: { sum: number; count: number }[] = [];
  targets.forEach((t, i) => {
    blocks.push({ sum: t - i * gap, count: 1 });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (a.sum / a.count <= b.sum / b.count) break;
      a.sum += b.sum;
      a.count += b.count;
      blocks.pop();
    }
  });
  const out: number[] = [];
  for (const b of blocks) {
    for (let k = 0; k < b.count; k++)
      out.push(b.sum / b.count + out.length * gap);
  }
  return out;
}

export function placeLabels(
  points: { zone: Zone; x: number; y: number }[],
  centre: { x: number; y: number },
  radius: number,
  /** Where tags may go: `top` to `height` down the canvas, 0 to `width`. */
  bounds: { width: number; height: number; top?: number },
  previousSides: Partial<Record<Zone, Side>> = {},
): ScreenLabel[] {
  const offset = radius + 78;
  // Every tag stays wholly on the canvas, however near its column is to the
  // edge.
  const keepOn = (x: number, zone: Zone) => {
    const hw = tagHalfWidth(zone) + EDGE;
    return Math.min(bounds.width - hw, Math.max(hw, x));
  };
  const laid = points.map((p) => {
    const side = chooseSide(
      p.zone,
      p.x,
      centre.x,
      radius,
      previousSides[p.zone],
    );
    // The Cast shadow lies out on the ground, often where the column is, so
    // its tag hangs just below the shadow instead, on its own side.
    const x =
      p.zone === "cast-shadow"
        ? side === "left"
          ? Math.min(p.x, centre.x - CAST_INSET)
          : Math.max(p.x, centre.x + CAST_INSET)
        : side === "left"
          ? centre.x - offset
          : centre.x + offset;
    return {
      ...p,
      side,
      tagX: keepOn(x, p.zone),
      wantY: p.zone === "cast-shadow" ? p.y + CAST_DROP : p.y,
    };
  });

  // Two columns, unless the canvas is so narrow that they'd run into each
  // other; then every tag shares one stack, so none can overlap.
  const extent = (side: Side) => {
    const col = laid.filter((l) => l.side === side);
    return col.length
      ? [
          Math.min(...col.map((l) => l.tagX - tagHalfWidth(l.zone))),
          Math.max(...col.map((l) => l.tagX + tagHalfWidth(l.zone))),
        ]
      : null;
  };
  const left = extent("left");
  const right = extent("right");
  const crowded = left && right && left[1] + EDGE > right[0];
  const stacks = crowded
    ? [laid]
    : [
        laid.filter((l) => l.side === "left"),
        laid.filter((l) => l.side === "right"),
      ];

  const out: ScreenLabel[] = [];
  for (const stack of stacks) {
    if (!stack.length) continue;
    stack.sort((a, b) => ZONES.indexOf(a.zone) - ZONES.indexOf(b.zone));
    const ys = stackApart(
      stack.map((l) => l.wantY),
      TAG_GAP,
    );
    // Keep the whole stack on screen without squeezing it.
    const top = (bounds.top ?? 0) + TAG_HALF_HEIGHT + EDGE;
    const bottom = bounds.height - TAG_HALF_HEIGHT - EDGE;
    const shift =
      ys[0] < top
        ? top - ys[0]
        : ys[ys.length - 1] > bottom
          ? bottom - ys[ys.length - 1]
          : 0;
    stack.forEach((l, i) =>
      out.push({
        zone: l.zone,
        at: { x: l.x, y: l.y },
        tag: { x: l.tagX, y: ys[i] + shift },
        side: l.side,
      }),
    );
  }
  return out;
}
