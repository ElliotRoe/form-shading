import { describe, expect, it } from "vitest";
import type { Zone } from "$lib/domain/zones";
import { placeLabels, stackApart, TAG_GAP, type Side } from "./labels";

const centre = { x: 400, y: 300 };
const radius = 120;
const bounds = { width: 960, height: 700 };

describe("stackApart", () => {
  it("leaves tags alone when they don't overlap", () => {
    expect(stackApart([100, 200, 300], 30)).toEqual([100, 200, 300]);
  });

  it("slides overlapping tags apart just enough, keeping their order", () => {
    const ys = stackApart([200, 205, 190], 30);
    expect(ys[1] - ys[0]).toBeCloseTo(30);
    expect(ys[2] - ys[1]).toBeCloseTo(30);
    // Centred on where they wanted to be.
    expect((ys[0] + ys[1] + ys[2]) / 3).toBeCloseTo((200 + 205 + 190) / 3);
  });

  it("changes smoothly as the targets move through each other", () => {
    let last = stackApart([200, 260], 30);
    for (let y = 259; y >= 140; y--) {
      const next = stackApart([200, y], 30);
      expect(Math.abs(next[0] - last[0])).toBeLessThanOrEqual(1);
      expect(Math.abs(next[1] - last[1])).toBeLessThanOrEqual(1);
      last = next;
    }
  });
});

describe("placeLabels", () => {
  const points: { zone: Zone; x: number; y: number }[] = [
    { zone: "highlight", x: 360, y: 250 },
    { zone: "midtone", x: 380, y: 270 },
    { zone: "core-shadow", x: 470, y: 320 },
    { zone: "reflected-light", x: 455, y: 360 },
    { zone: "cast-shadow", x: 600, y: 420 },
  ];

  it("gives the same layout every frame when nothing moves", () => {
    let sides: Partial<Record<Zone, Side>> = {};
    const first = placeLabels(points, centre, radius, bounds, sides);
    for (let frame = 0; frame < 30; frame++) {
      sides = Object.fromEntries(first.map((l) => [l.zone, l.side]));
      expect(placeLabels(points, centre, radius, bounds, sides)).toEqual(first);
    }
  });

  it("never overlaps tags on the same side", () => {
    const placed = placeLabels(points, centre, radius, bounds);
    for (const side of ["left", "right"]) {
      const ys = placed
        .filter((l) => l.side === side)
        .map((l) => l.tag.y)
        .sort((a, b) => a - b);
      for (let i = 1; i < ys.length; i++) {
        expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(TAG_GAP - 1e-9);
      }
    }
  });

  it("keeps a tag on its side while its anchor wobbles near the middle", () => {
    let sides: Partial<Record<Zone, Side>> = {};
    const seen = new Set<Side>();
    for (let i = 0; i < 40; i++) {
      const x = centre.x + Math.sin(i) * radius * 0.4;
      const [l] = placeLabels(
        [{ zone: "midtone", x, y: 300 }],
        centre,
        radius,
        bounds,
        sides,
      );
      sides = { midtone: l.side };
      seen.add(l.side);
    }
    expect(seen.size).toBe(1);
  });

  it("moves tags smoothly as the anchors drift", () => {
    let sides: Partial<Record<Zone, Side>> = {};
    let last = placeLabels(points, centre, radius, bounds, sides);
    for (let t = 1; t <= 100; t++) {
      const moved = points.map((p) => ({ ...p, y: p.y + t * 0.8 }));
      sides = Object.fromEntries(last.map((l) => [l.zone, l.side]));
      const next = placeLabels(moved, centre, radius, bounds, sides);
      for (const l of next) {
        const before = last.find((b) => b.zone === l.zone)!;
        expect(Math.abs(l.tag.y - before.tag.y)).toBeLessThan(2);
        expect(l.tag.x).toBe(before.tag.x);
      }
      last = next;
    }
  });
});
