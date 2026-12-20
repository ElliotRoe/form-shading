// Light-control maths: where the Light sits for a given Around, Height and
// Distance, how much light reaches a point on the form, and how a drag on the
// bulb turns back into Around and Height. Plain tuples keep it testable and
// free of three.js.

import { clampLight, type Light } from "./settings";

export type Vec3 = [number, number, number];

const DEG = Math.PI / 180;

/** The fixed three-quarter view looks at the form from this azimuth. */
export const CAMERA_AZIMUTH_DEG = 35;

/** How far back and how high the fixed view's camera sits. */
export const CAMERA_DISTANCE = 9.6;
export const CAMERA_HEIGHT = 4.6;

/** Where the camera sits in the fixed three-quarter view. */
export function fixedCameraPosition(): Vec3 {
  const a = CAMERA_AZIMUTH_DEG * DEG;
  return [
    CAMERA_DISTANCE * Math.sin(a),
    CAMERA_HEIGHT,
    CAMERA_DISTANCE * Math.cos(a),
  ];
}

/** Distance at which the Light is at its stated Brightness. */
export const REFERENCE_DISTANCE = 6;

/**
 * Real point lights fade with the square of distance. That would turn the far
 * end of the Distance slider almost black, so the fade is much gentler.
 */
export const FALLOFF_POWER = 0.6;

/** The faint light bouncing up from the ground (Room light). */
export const ROOM_LIGHT = 0.38;
/** The faint light every shadow keeps. */
export const ROOM_LIGHT_FLOOR = 0.04;
/** How high off the ground the bounced light reaches. */
export const ROOM_LIGHT_REACH = 0.8;

/**
 * Light bounced back off the room on the side away from the Light, like the
 * walls and floor lighting it up again. It reaches surfaces that face away
 * from the Light across the room (sideways, not up or down), so the band
 * just past the turn into shadow stays darkest (the Core shadow) and the far
 * edge of the shadow side lifts into Reflected light: none where the
 * surface faces BOUNCE_FROM away (as n·(-l) across the floor), all of it by
 * BOUNCE_FULL.
 */
export const BOUNCE_LIGHT = 0.3;
export const BOUNCE_FROM = 0.45;
export const BOUNCE_FULL = 0.8;
/** How much of the lit side's brightness comes from direct light. */
export const DIFFUSE_WEIGHT = 0.95;
export const SPECULAR_WEIGHT = 0.35;
export const SPECULAR_POWER = 30;

export function lightPosition(light: Light): Vec3 {
  const a = (CAMERA_AZIMUTH_DEG - light.around) * DEG;
  const h = light.height * DEG;
  const flat = light.distance * Math.cos(h);
  return [flat * Math.sin(a), light.distance * Math.sin(h), flat * Math.cos(a)];
}

/** Turns a world position back into Around, Height and Distance. */
export function lightFromPosition(p: Vec3, brightness: number): Light {
  const distance = Math.hypot(p[0], p[1], p[2]);
  const flat = Math.hypot(p[0], p[2]);
  const height = Math.atan2(Math.max(0, p[1]), flat) / DEG;
  const a = Math.atan2(p[0], p[2]) / DEG;
  const around = CAMERA_AZIMUTH_DEG - a;
  return clampLight({ around, height, distance, brightness });
}

/** How strong the Light is when it arrives, before the surface angle. */
export function lightStrength(light: Light): number {
  const falloff = Math.pow(REFERENCE_DISTANCE / light.distance, FALLOFF_POWER);
  return (light.brightness / 80) * falloff;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: Vec3, b: Vec3) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function normalize(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Room light at a point: strongest on surfaces facing down and near the ground. */
/**
 * Light bounced up off the ground. It only reaches a narrow band low on the
 * form (the Reflected light), strongest where the surface faces down toward
 * the ground, so the Core shadow above it stays clearly darker. A faint
 * floor keeps any shadow off pure black.
 */
export function roomLight(point: Vec3, normal: Vec3, toLight: Vec3): number {
  const facingDown = Math.max(-normal[1], 0);
  const nearGround = 1 - smoothstep(0, ROOM_LIGHT_REACH, point[1]);
  // Which way the Light lies across the floor; fades out when it's overhead.
  const across = Math.hypot(toLight[0], toLight[2]);
  const away =
    across > 1e-6
      ? -(normal[0] * toLight[0] + normal[2] * toLight[2]) / across
      : 0;
  return (
    ROOM_LIGHT_FLOOR +
    ROOM_LIGHT * nearGround * (0.35 + 0.65 * smoothstep(0, 0.85, facingDown)) +
    BOUNCE_LIGHT *
      smoothstep(BOUNCE_FROM, BOUNCE_FULL, away) *
      smoothstep(0.05, 0.2, across)
  );
}

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Lightness of a point on the form, 0 (no light) to about 1 (Highlight).
 * The shader computes the same thing per pixel; this copy places the Light
 * labels.
 */
export function lightness(
  point: Vec3,
  normal: Vec3,
  light: Light,
  eye: Vec3,
): number {
  const lp = lightPosition(light);
  const l = normalize(sub(lp, point));
  const v = normalize(sub(eye, point));
  const h = normalize(add(l, v));
  const strength = lightStrength(light);
  const nl = dot(normal, l);
  const diffuse = Math.max(nl, 0) * DIFFUSE_WEIGHT * strength;
  const spec =
    nl > 0
      ? Math.pow(Math.max(dot(normal, h), 0), SPECULAR_POWER) *
        SPECULAR_WEIGHT *
        strength
      : 0;
  return diffuse + spec + roomLight(point, normal, l);
}

/**
 * Where a drag ray meets the dome the Light moves on. Of the two places the
 * ray crosses the dome, it takes the one nearer the bulb's current position,
 * so a bulb behind the form stays behind it. A ray that misses the dome lands
 * on the dome's edge nearest the ray.
 */
export function dragOnDome(
  origin: Vec3,
  direction: Vec3,
  radius: number,
  current: Vec3,
): Vec3 {
  const d = normalize(direction);
  const b = dot(origin, d);
  const c = dot(origin, origin) - radius * radius;
  const disc = b * b - c;
  let hit: Vec3;
  if (disc >= 0) {
    const s = Math.sqrt(disc);
    const p1 = add(origin, scale(d, -b - s));
    const p2 = add(origin, scale(d, -b + s));
    const d1 = dot(sub(p1, current), sub(p1, current));
    const d2 = dot(sub(p2, current), sub(p2, current));
    hit = d1 <= d2 ? p1 : p2;
  } else {
    const closest = add(origin, scale(d, -b));
    hit = scale(normalize(closest), radius);
  }
  if (hit[1] < 0) {
    const flat = normalize([hit[0], 0, hit[2]]);
    hit = scale(flat, radius);
  }
  return hit;
}
