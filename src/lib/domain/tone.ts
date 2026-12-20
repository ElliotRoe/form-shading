// Tone → marks. A tone runs from 0 (bare paper) to 1 (as dark as graphite
// gets). Each shading technique turns a tone into marks in its own way; the
// shader in `$lib/render/shaders.ts` is generated from these same numbers so
// the Value scale, the tests and the drawing always agree.

import type { Technique } from "./settings";

/** Lightness this close to full stays bare paper. */
export const TONE_FLOOR = 0.12;
export const TONE_GAMMA = 1.1;
/**
 * The darkest tone light alone gives the form (its Core shadow). Darker
 * tones are kept for the Cast shadow near the form and, darkest of all, the
 * Occlusion shadow, so the darks always read in that order.
 */
export const FORM_TONE_MAX = 0.84;

/** Darkness from lightness: well-lit areas stay bare paper. */
export function toneFromLightness(lightness: number): number {
  const t = Math.min(
    1,
    Math.max(0, (1 - lightness - TONE_FLOOR) / (1 - TONE_FLOOR)),
  );
  return Math.pow(t, TONE_GAMMA) * FORM_TONE_MAX;
}

export interface Ramp {
  start: number;
  end: number;
}

/**
 * Screen pixels between hatching stroke seeds at Medium Mark size. Strokes
 * are drawn flat on the page, so this spacing is the same all over the form.
 */
export const HATCH_CELL_PX = 6;

/** Hatching uses one set of strokes that gets denser and heavier. */
export const HATCHING_LAYERS: Ramp[] = [{ start: 0.03, end: 0.95 }];

/**
 * Cross-hatching starts like Hatching, then lays a second set across the
 * first, then a third, as the tone darkens.
 */
export const CROSS_HATCHING_LAYERS: Ramp[] = [
  { start: 0.03, end: 0.5 },
  { start: 0.38, end: 0.78 },
  { start: 0.68, end: 1.0 },
];

/**
 * Darker than any tone light alone gives the form (the Cast shadow by the
 * form and the Occlusion shadow), Hatching and Cross-hatching lay one more
 * set of strokes between the first set, in its direction, so the densest
 * strokes go there.
 */
export const DEEPEST_STROKES: Ramp = { start: 0.8, end: 1.0 };

export const STIPPLING_RAMP: Ramp = { start: 0.04, end: 1.0 };

/** Share of dot sites used before the dots start to merge. */
export const STIPPLING_MAX_DENSITY = 0.9;

/**
 * In the darkest tones the dots fill every site and grow until they merge,
 * so the Core shadow reads near-black, as on the pen and ink handout.
 */
export const STIPPLING_MERGE: Ramp = { start: 0.6, end: 1.0 };

/** Extra dot radius at the darkest tone, in dot spacings. */
export const STIPPLING_MERGE_GROWTH = 0.36;

/**
 * Blending's value curve: darkness = 1 - (1 - tone)^BLENDING_CURVE. It
 * pushes the shadow side deep: the Midtone lands near 60% of paper white,
 * the Core shadow near 15%, the Cast shadow near 8–10% beside the form, and
 * the Occlusion shadow near soft graphite black.
 */
export const BLENDING_CURVE = 1.4;

export function ramp(r: Ramp, tone: number): number {
  return Math.min(1, Math.max(0, (tone - r.start) / (r.end - r.start)));
}

/** How strong each set of strokes is at a tone, from 0 (absent) to 1 (full). */
export function strokeLayers(technique: Technique, tone: number): number[] {
  if (technique === "hatching")
    return HATCHING_LAYERS.map((r) => ramp(r, tone));
  if (technique === "cross-hatching") {
    return CROSS_HATCHING_LAYERS.map((r) => ramp(r, tone));
  }
  return [];
}

/** How strong the extra, deepest set of strokes is at a tone. */
export function deepestStrokes(tone: number): number {
  return ramp(DEEPEST_STROKES, tone);
}

/** Share of dot sites that get a dot at a tone. */
export function stippleDensity(tone: number): number {
  const base =
    Math.pow(ramp(STIPPLING_RAMP, tone), 1.3) * STIPPLING_MAX_DENSITY;
  return base + (1 - base) * ramp(STIPPLING_MERGE, tone);
}

/** How much the dots grow at a tone, in dot spacings: 0 until they merge. */
export function stippleGrowth(tone: number): number {
  return Math.pow(ramp(STIPPLING_MERGE, tone), 1.5) * STIPPLING_MERGE_GROWTH;
}

/** Graphite darkness for Blending at a tone. */
export function blendDarkness(tone: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, tone)), BLENDING_CURVE);
}

/** The tones shown in the Value scale, lightest first. */
export const VALUE_SCALE_STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1];

/**
 * The Cast shadow is darker than the Core shadow beside the form and lightens
 * as it stretches away: its tone runs from CAST_SHADOW_NEAR against the form
 * to CAST_SHADOW_FAR CAST_SHADOW_FADE world units from it.
 */
export const CAST_SHADOW_NEAR = 0.92;
export const CAST_SHADOW_FAR = 0.64;
export const CAST_SHADOW_FADE = 3.2;

/**
 * The Occlusion shadow, the darkest mark in the drawing. It is part of the
 * Cast shadow, not a shape of its own: inside the shadow (and right under the
 * form) it deepens the Cast shadow toward black where the form touches the
 * ground, fading out OCCLUSION_REACH × the form's contact size (its radius,
 * or half its width) away, so the tone falls off smoothly from the contact
 * out along the shadow with no seam.
 */
export const OCCLUSION_REACH = 0.55;
/**
 * Where no Cast shadow falls, the Occlusion shadow is only a thin dark line
 * hugging the base, gone OCCLUSION_LINE × the contact size away.
 */
export const OCCLUSION_LINE = 0.04;

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Lays tone `b` over tone `a`, as one more layer of graphite would. */
const over = (a: number, b: number) => a + (1 - a) * b;

/**
 * Tone on the ground: one tone for the Cast shadow and the Occlusion shadow
 * together, drawn in one pass of marks. `shade` is how much of the Light the
 * form blocks (0 to 1), `fromForm` how far from the form's surface (0 where
 * they touch), and `size` the form's contact size.
 */
export function groundTone(
  shade: number,
  fromForm: number,
  size: number,
): number {
  const fall = smooth(0, CAST_SHADOW_FADE, fromForm);
  const cast =
    shade * (CAST_SHADOW_NEAR + (CAST_SHADOW_FAR - CAST_SHADOW_NEAR) * fall);
  const pool = 1 - smooth(0, OCCLUSION_REACH * size, fromForm);
  const line = 1 - smooth(0, OCCLUSION_LINE * size, fromForm);
  return over(over(cast, pool * shade), line);
}

/**
 * The Occlusion shadow on the form itself, 0 to 1: full where it meets the
 * ground. On the shadow side (`nl`, n·l, at or below 0) it fades out
 * OCCLUSION_REACH × `size` up from the contact; on the lit side it is only
 * the thin contact line. It overrides the Reflected light and Room light
 * right at the contact.
 */
export function formOcclusion(
  fromContact: number,
  size: number,
  nl: number,
): number {
  const shadow = shadowSide(nl);
  const o = 1 - smooth(0, OCCLUSION_REACH * size, fromContact);
  const line = 1 - smooth(0, OCCLUSION_LINE * size, fromContact);
  return over(o * o * shadow, line);
}

/**
 * The Outline's width in screen pixels at Medium Mark size: OUTLINE_PLAIN
 * where it stays even (the Guide lines Display mode), OUTLINE_DARKEST where
 * the edge is darkest. It thins smoothly as the tone just inside the edge
 * lightens, and is gone by Highlight tones (below OUTLINE_RAMP.start).
 */
export const OUTLINE_PLAIN = 1.7;
export const OUTLINE_DARKEST = 3.4;
export const OUTLINE_RAMP: Ramp = { start: 0.1, end: 0.78 };
/**
 * Within this height of the ground the Outline stays full width, so it runs
 * into the Occlusion shadow where the form meets the ground.
 */
export const OUTLINE_GROUND_REACH = 0.18;
/**
 * On the lit side the Occlusion shadow is only a thin contact line, so there
 * the Outline along the ground thins to this width (pixels at Medium) instead
 * of swelling to OUTLINE_DARKEST, and a Cone's or Cylinder's lit base edge
 * stays a thin line, not a dark crescent.
 */
export const OUTLINE_CONTACT_LIT = 1.2;

/**
 * How far round into the shadow side a surface is, 0 (lit, n·l at or above
 * 0.4) to 1 (n·l at or below 0): the same turn the Occlusion shadow uses.
 */
export const shadowSide = (nl: number) => 1 - smooth(0, 0.4, nl);

/**
 * Outline width (pixels at Medium) for the tone just inside the edge, at a
 * point `height` above the ground where the surface faces the Light by `nl`.
 */
export function outlineWidth(tone: number, height: number, nl = -1): number {
  const lit = smooth(OUTLINE_RAMP.start, OUTLINE_RAMP.end, tone);
  const near = 1 - smooth(0, OUTLINE_GROUND_REACH, height);
  const contact =
    OUTLINE_CONTACT_LIT / OUTLINE_DARKEST +
    (1 - OUTLINE_CONTACT_LIT / OUTLINE_DARKEST) * shadowSide(nl);
  return OUTLINE_DARKEST * Math.max(lit, near * contact);
}
