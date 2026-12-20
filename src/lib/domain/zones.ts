// Where each Light label points. Curved forms get the five Light zones; the
// Cube names whole faces instead, because a flat face is about one tone.
//
// Each zone is found by sampling the same lighting the drawing uses: every
// sample point on the form belongs to each zone by a smooth amount, and the
// label's dot goes at the middle of the part of that zone the fixed view can
// see. Smooth amounts mean the dot slides as the Light moves rather than
// hopping, and it depends only on the Light, never on where a student has
// turned the view (the page fades a label whose spot turns away).
//
// A zone the fixed view can't see, or can only see as a sliver at the rim,
// is reported as missing with a reason, so the page can say why it isn't
// labelled.

import {
  CONE,
  contactDistance,
  contactSize,
  CUBE,
  CYLINDER,
  flatFaces,
  SPHERE,
} from "./forms";
import { formOcclusion } from "./tone";
import {
  dot,
  fixedCameraPosition,
  lightness,
  lightPosition,
  normalize,
  smoothstep,
  type Vec3,
} from "./light";
import type { Form, Light } from "./settings";

export const ZONES = [
  "highlight",
  "light-face",
  "midtone",
  "midtone-face",
  "core-shadow",
  "shadow-face",
  "reflected-light",
  "cast-shadow",
] as const;
export type Zone = (typeof ZONES)[number];

export const ZONE_NAMES: Record<Zone, string> = {
  highlight: "Highlight",
  "light-face": "Light face",
  midtone: "Midtone",
  "midtone-face": "Midtone face",
  "core-shadow": "Core shadow",
  "shadow-face": "Shadow face",
  "reflected-light": "Reflected light",
  "cast-shadow": "Cast shadow",
};

export interface ZoneLabel {
  zone: Zone;
  point: Vec3;
  /**
   * Which way the surface faces at the dot, so the page can fade the label
   * when that side turns away. Null for the Cast shadow, which lies on the
   * ground and is faded when the form hides it instead.
   */
  normal: Vec3 | null;
  /**
   * How clearly the fixed view shows this zone, from 0 (not at all) to 1.
   * Changes smoothly, so the page can fade a label in and out without it
   * flickering at a cut-off.
   */
  shown: number;
}

export interface MissingZone {
  zone: Zone;
  /** Why it isn't labelled, to finish "Highlight: …". */
  reason: string;
}

export interface ZoneReport {
  labels: ZoneLabel[];
  missing: MissingZone[];
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => add(a, scale(sub(b, a), t));

/** The camera of the fixed view, which the labels are laid out for. */
export const EYE: Vec3 = fixedCameraPosition();

// --- Sampling a Curved form --------------------------------------------------

interface Sample {
  point: Vec3;
  normal: Vec3;
  /** The bit of surface this sample stands for. */
  area: number;
}

const SAMPLES = new Map<Form, Sample[]>();

/** An even spread of points over a Curved form's visible surfaces. */
export function surfaceSamples(form: Form): Sample[] {
  const cached = SAMPLES.get(form);
  if (cached) return cached;
  const out: Sample[] = [];
  if (form === "sphere") {
    const r = SPHERE.radius;
    const n = 4000;
    const area = (4 * Math.PI * r * r) / n;
    for (let i = 0; i < n; i++) {
      // A Fibonacci spiral spreads the points evenly.
      const y = 1 - (2 * (i + 0.5)) / n;
      const ring = Math.sqrt(1 - y * y);
      const a = i * 2.399963229728653;
      const normal: Vec3 = [ring * Math.cos(a), y, ring * Math.sin(a)];
      out.push({
        point: [normal[0] * r, r + y * r, normal[2] * r],
        normal,
        area,
      });
    }
  } else if (form === "cylinder" || form === "cone") {
    const { radius: r, height: h } = form === "cone" ? CONE : CYLINDER;
    const slope = form === "cone" ? r / h : 0;
    const rows = 40;
    const cols = 120;
    for (let i = 0; i < rows; i++) {
      const y = ((i + 0.5) / rows) * h;
      const reach = form === "cone" ? r * (1 - y / h) : r;
      for (let j = 0; j < cols; j++) {
        const a = ((j + 0.5) / cols) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        out.push({
          point: [c * reach, y, s * reach],
          normal: normalize([c, slope, s]),
          area: ((2 * Math.PI * reach) / cols) * (h / rows),
        });
      }
    }
    if (form === "cylinder") {
      // The top, which the Light can catch from above.
      const ringsTop = 12;
      for (let i = 0; i < ringsTop; i++) {
        const rr = ((i + 0.5) / ringsTop) * r;
        const around = Math.max(6, Math.round(cols * (rr / r)));
        for (let j = 0; j < around; j++) {
          const a = ((j + 0.5) / around) * Math.PI * 2;
          out.push({
            point: [Math.cos(a) * rr, h, Math.sin(a) * rr],
            normal: [0, 1, 0],
            area: ((2 * Math.PI * rr) / around) * (r / ringsTop),
          });
        }
      }
    }
  }
  SAMPLES.set(form, out);
  return out;
}

/**
 * How much of a sample the fixed view sees: none at the rim, where a zone
 * would only show as a sliver, all of it when facing the camera squarely.
 */
function seen(point: Vec3, normal: Vec3): number {
  const facing = dot(normal, normalize(sub(EYE, point)));
  return smoothstep(0.12, 0.4, facing);
}

/** Smooth step down from 1 to 0 between a and b (a < b). */
const below = (x: number, a: number, b: number) => 1 - smoothstep(a, b, x);

/** Puts a point near a Curved form back onto its surface. */
function ontoSurface(form: Form, p: Vec3): { point: Vec3; normal: Vec3 } {
  if (form === "sphere") {
    const r = SPHERE.radius;
    const n = normalize(sub(p, [0, r, 0]));
    return { point: add([0, r, 0], scale(n, r)), normal: n };
  }
  const { radius: r, height: h } = form === "cone" ? CONE : CYLINDER;
  const flat = Math.hypot(p[0], p[2]);
  // Mostly on the Cylinder's top: stay there.
  if (form === "cylinder" && p[1] > h * 0.97 && flat < r * 0.75) {
    return { point: [p[0], h, p[2]], normal: [0, 1, 0] };
  }
  const y = Math.min(h * 0.92, Math.max(h * 0.06, p[1]));
  const reach = form === "cone" ? r * (1 - y / h) : r;
  const c = flat < 1e-6 ? 1 : p[0] / flat;
  const s = flat < 1e-6 ? 0 : p[2] / flat;
  const slope = form === "cone" ? r / h : 0;
  return { point: [c * reach, y, s * reach], normal: normalize([c, slope, s]) };
}

/**
 * Share of the visible form a zone must cover to be labelled; below the
 * lower figure it is hidden, and in between it fades.
 */
const SHOW_FROM = 0.015;
const SHOW_FULLY = 0.05;
/** The Reflected light must be this much lighter than the Core shadow. */
const REFLECTED_LIFT = 0.05;
const REFLECTED_LIFT_FULLY = 0.1;

const CURVED_ZONES = [
  "highlight",
  "midtone",
  "core-shadow",
  "reflected-light",
] as const;

function curvedZones(form: Form, light: Light): ZoneReport {
  const lp = lightPosition(light);
  const samples = surfaceSamples(form);
  const size = contactSize(form);
  const n = samples.length;
  const nl = new Float64Array(n);
  const lit = new Float64Array(n);
  const vis = new Float64Array(n);
  let visibleArea = 0;
  let brightest = 1e-6;
  for (let i = 0; i < n; i++) {
    const s = samples[i];
    nl[i] = dot(s.normal, normalize(sub(lp, s.point)));
    // The Occlusion shadow darkens the form where it meets the ground, as
    // the shader does.
    lit[i] =
      lightness(s.point, s.normal, light, EYE) *
      (1 - formOcclusion(contactDistance(s.point), size, nl[i]));
    vis[i] = seen(s.point, s.normal);
    visibleArea += s.area * vis[i];
    brightest = Math.max(brightest, lit[i]);
  }

  // How much a sample belongs to each zone, in CURVED_ZONES order.
  const member = (i: number, out: number[]) => {
    const c = nl[i];
    const l = lit[i];
    // The brightest spot, where the Light catches the form most directly.
    out[0] = smoothstep(0.72, 0.9, l / brightest) * smoothstep(0, 0.1, c);
    // The lit side between the Highlight and the turn into shadow.
    out[1] = smoothstep(0.12, 0.3, c) * below(c, 0.55, 0.72);
    // The darkest band just past the turn, away from the bounced light.
    out[2] =
      below(c, -0.06, 0.02) * smoothstep(-0.55, -0.3, c) * below(l, 0.07, 0.16);
    // The part of the shadow side that the room and ground light up again.
    out[3] = below(c, -0.08, 0.0) * smoothstep(0.14, 0.24, l);
  };

  // Weighted sums for each zone: weight, position and lightness.
  const sums = CURVED_ZONES.map(() => ({ w: 0, x: 0, y: 0, z: 0, lit: 0 }));
  const m = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    if (vis[i] <= 0) continue;
    member(i, m);
    const s = samples[i];
    const base = vis[i] * s.area;
    for (let k = 0; k < 4; k++) {
      const w = m[k] * base;
      if (w <= 0) continue;
      const t = sums[k];
      t.w += w;
      t.x += s.point[0] * w;
      t.y += s.point[1] * w;
      t.z += s.point[2] * w;
      t.lit += lit[i] * w;
    }
  }

  const labels: ZoneLabel[] = [];
  const missing: MissingZone[] = [];
  let coreLit: number | null = null;

  CURVED_ZONES.forEach((zone, k) => {
    const t = sums[k];
    const area = t.w / visibleArea;
    // The Highlight is a small spot by nature, so it needs less room.
    const need = zone === "highlight" ? 0.3 : 1;
    let shown = smoothstep(SHOW_FROM * need, SHOW_FULLY * need, area);
    let reason = "on the far side";
    const zoneLit = t.w > 0 ? t.lit / t.w : 0;
    if (zone === "reflected-light" && coreLit !== null && t.w > 0) {
      // Only worth naming when it really is lighter than the Core shadow.
      shown *= smoothstep(
        REFLECTED_LIFT,
        REFLECTED_LIFT_FULLY,
        zoneLit - coreLit,
      );
      if (area >= SHOW_FROM * need) reason = "too faint to see here";
    }
    if (t.w <= 0 || shown < 0.5) missing.push({ zone, reason });
    if (t.w <= 0) return;
    if (zone === "core-shadow") coreLit = zoneLit;
    const on = ontoSurface(form, [t.x / t.w, t.y / t.w, t.z / t.w]);
    labels.push({ zone, point: on.point, normal: on.normal, shown });
  });
  return { labels, missing };
}

// --- The Cube ----------------------------------------------------------------

function flatZones(form: Form, light: Light): ZoneReport {
  const lp = lightPosition(light);
  const faces = flatFaces(form)
    .map((f) => ({
      ...f,
      nl: dot(f.normal, normalize(sub(lp, f.centroid))),
      lit: lightness(f.centroid, f.normal, light, EYE),
      vis: seen(f.centroid, f.normal),
    }))
    .filter((f) => f.vis > 0);

  // A face the Light only grazes reads as shadow, so it counts as one.
  const lit = faces.filter((f) => f.nl > 0.2).sort((a, b) => b.nl - a.nl);
  const shadow = faces.filter((f) => f.nl <= 0.2).sort((a, b) => a.lit - b.lit);
  const labels: ZoneLabel[] = [];
  const missing: MissingZone[] = [];
  const face = (zone: Zone, f: (typeof faces)[number], point = f.centroid) =>
    labels.push({ zone, point, normal: f.normal, shown: f.vis });

  if (lit[0]) face("light-face", lit[0]);
  else missing.push({ zone: "light-face", reason: "on the far side" });
  if (lit[1]) face("midtone-face", lit[1]);
  if (shadow[0]) {
    face("shadow-face", shadow[0]);
    if (shadow[0].normal[1] < 0.75) {
      face(
        "reflected-light",
        shadow[0],
        lerp(shadow[0].centroid, shadow[0].bottom, 0.72),
      );
    }
  } else {
    missing.push({ zone: "shadow-face", reason: "on the far side" });
  }
  return { labels, missing };
}

// --- The Cast shadow ---------------------------------------------------------

/** Distance from a point to the form's surface (negative inside). */
export function formDistance(form: Form, p: Vec3): number {
  if (form === "sphere") {
    const r = SPHERE.radius;
    return Math.hypot(p[0], p[1] - r, p[2]) - r;
  }
  if (form === "cube") {
    const h = CUBE.side / 2;
    const q = [Math.abs(p[0]) - h, Math.abs(p[1] - h) - h, Math.abs(p[2]) - h];
    const out = Math.hypot(...q.map((v) => Math.max(v, 0)));
    return out + Math.min(Math.max(q[0], q[1], q[2]), 0);
  }
  if (form === "cylinder") {
    const { radius: r, height: h } = CYLINDER;
    const d = [Math.hypot(p[0], p[2]) - r, Math.abs(p[1] - h / 2) - h / 2];
    return (
      Math.min(Math.max(d[0], d[1]), 0) +
      Math.hypot(Math.max(d[0], 0), Math.max(d[1], 0))
    );
  }
  // Cone: distance in the (out, up) plane to the triangle's slanted side and
  // base, which is exact enough for spotting shadow and hidden ground.
  const { radius: r, height: h } = CONE;
  const x = Math.hypot(p[0], p[2]);
  const y = p[1];
  const len = Math.hypot(r, h);
  const side = (x * h + (y - h) * r) / len;
  return Math.max(side, -y, y - h);
}

/**
 * How clear the straight path from a to b is of the form: 1 well clear, 0
 * blocked, soft in between (the same soft-shadow trick the ground shader
 * uses), so anything weighted by it changes smoothly.
 */
function clearance(form: Form, a: Vec3, b: Vec3, softness: number): number {
  const d = sub(b, a);
  const length = Math.hypot(...d);
  const dir = scale(d, 1 / length);
  let res = 1;
  let t = 0.03;
  while (t < length) {
    const h = formDistance(form, add(a, scale(dir, t)));
    res = Math.min(res, (softness * h) / t);
    if (res < 0.002) return 0;
    t += Math.min(Math.max(h, 0.02), 0.4);
  }
  return Math.min(1, Math.max(0, res));
}

/** How far out from the form's outline the Cast shadow's dot may sit. */
const CAST_REACH = 0.35;

/** Points on the ground around the form, each standing for a bit of area. */
const GROUND: { point: Vec3; area: number }[] = (() => {
  const out: { point: Vec3; area: number }[] = [];
  for (let i = 0; i < 26; i++) {
    const r = 0.05 + i * 0.1;
    for (let j = 0; j < 64; j++) {
      const a = ((j + 0.5) / 64) * Math.PI * 2;
      out.push({ point: [Math.cos(a) * r, 0.01, Math.sin(a) * r], area: r });
    }
  }
  return out;
})();

/**
 * The Cast shadow's dot: on the ground just past the form's outline as the
 * fixed view sees it, inside the shadow. It is the middle of the shadowed,
 * visible ground hugging the form, so it slides smoothly as the Light moves.
 * Null, with a reason, when no part of the shadow shows.
 */
export function castShadowPoint(
  form: Form,
  light: Light,
): { point: Vec3; reason?: undefined } | { point: null; reason: string } {
  const lp = lightPosition(light);
  const lightFlat = Math.hypot(lp[0], lp[2]);
  if (lightFlat < 0.3) {
    return { point: null, reason: "right under the form" };
  }
  const away: Vec3 = [-lp[0] / lightFlat, 0, -lp[2] / lightFlat];
  // Score each bit of ground by how shadowed, how visible and how close to
  // the form it is; the dot goes where the score peaks. Raising the scores
  // to a high power picks out the best patch (rather than averaging two
  // patches either side of the form, which could land behind it) while
  // still sliding smoothly.
  const scored: { point: Vec3; w: number }[] = [];
  let best = 0;
  for (const g of GROUND) {
    const gap = formDistance(form, g.point);
    if (gap < 0.06) continue;
    const near = Math.exp(-gap / CAST_REACH);
    if (near < 0.02) continue;
    const shade = 1 - clearance(form, g.point, lp, 10);
    if (shade < 0.05) continue;
    const seen = clearance(form, g.point, EYE, 14);
    // Favour ground the way the shadow falls, away from the Light.
    const flat = Math.hypot(g.point[0], g.point[2]);
    const along = (g.point[0] * away[0] + g.point[2] * away[2]) / flat;
    const w = near * shade * seen * smoothstep(-0.3, 0.7, along);
    best = Math.max(best, w);
    scored.push({ point: g.point, w });
  }
  const shown = smoothstep(0.08, 0.2, best);
  if (shown < 0.5) return { point: null, reason: "hidden behind the form" };
  let total = 0;
  let sum: Vec3 = [0, 0, 0];
  let top = scored[0];
  for (const it of scored) {
    const w = Math.pow(it.w / best, 8);
    total += w;
    sum = add(sum, scale(it.point, w));
    if (it.w > top.w) top = it;
  }
  const point: Vec3 = [sum[0] / total, 0.01, sum[2] / total];
  // Blending patches round a corner could land on the form; then use the
  // single best spot.
  return { point: formDistance(form, point) > 0.04 ? point : top.point };
}

/** Where each Light label points for a form under a Light, and which are missing. */
export function zoneReport(form: Form, light: Light): ZoneReport {
  const report =
    form === "cube" ? flatZones(form, light) : curvedZones(form, light);
  const cast = castShadowPoint(form, light);
  if (cast.point) {
    report.labels.push({
      zone: "cast-shadow",
      point: cast.point,
      normal: null,
      shown: 1,
    });
  } else {
    report.missing.push({ zone: "cast-shadow", reason: cast.reason });
  }
  return report;
}

/** The labels alone. */
export function zoneLabels(form: Form, light: Light): ZoneLabel[] {
  return zoneReport(form, light).labels;
}
