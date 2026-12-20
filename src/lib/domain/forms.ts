// The size and surface of each Form, in world units. Every form stands on the
// ground (y = 0), centred on the y axis. The render code builds meshes from
// these numbers and the Light labels use them to find where each Light zone
// falls.

import type { Form } from "./settings";
import type { Vec3 } from "./light";

export const SPHERE = { radius: 1 };
export const CUBE = { side: 1.7 };
export const CYLINDER = { radius: 0.8, height: 2 };
export const CONE = { radius: 1, height: 2.1 };

export const FLAT_FORMS: Form[] = ["cube"];
export const isFlatForm = (form: Form) => FLAT_FORMS.includes(form);

/** Height of the form's top above the ground. */
export function formHeight(form: Form): number {
  switch (form) {
    case "sphere":
      return SPHERE.radius * 2;
    case "cube":
      return CUBE.side;
    case "cylinder":
      return CYLINDER.height;
    case "cone":
      return CONE.height;
  }
}

/** Roughly how far the form reaches from its centre line along the ground. */
export function footprintRadius(form: Form): number {
  switch (form) {
    case "sphere":
      return SPHERE.radius * 0.4;
    case "cube":
      return CUBE.side * 0.62;
    case "cylinder":
      return CYLINDER.radius;
    case "cone":
      return CONE.radius * 0.8;
  }
}

export interface Face {
  centroid: Vec3;
  normal: Vec3;
  /** Middle of the face's lowest edge, where Reflected light gathers. */
  bottom: Vec3;
}

/** The faces of a Flat form (the base, which never shows, is left out). */
export function flatFaces(form: Form): Face[] {
  if (form === "cube") {
    const h = CUBE.side / 2;
    const s = CUBE.side;
    const sides: Face[] = (
      [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 0, 1],
        [0, 0, -1],
      ] as Vec3[]
    ).map((n) => ({
      centroid: [n[0] * h, h, n[2] * h],
      normal: n,
      bottom: [n[0] * h, 0, n[2] * h],
    }));
    return [
      ...sides,
      { centroid: [0, s, 0], normal: [0, 1, 0], bottom: [0, s, 0] },
    ];
  }
  return [];
}

/**
 * The size the Occlusion shadow scales with: the form's radius, or half the
 * Cube's width.
 */
export function contactSize(form: Form): number {
  switch (form) {
    case "sphere":
      return SPHERE.radius;
    case "cube":
      return CUBE.side / 2;
    case "cylinder":
      return CYLINDER.radius;
    case "cone":
      return CONE.radius;
  }
}

/**
 * How far a point on the form is from where it meets the ground, for the
 * Occlusion shadow: its height above the ground, so the band along the
 * bottom darkens on every form (even the Sphere, whose underside curves
 * down into the contact).
 */
export function contactDistance(p: Vec3): number {
  return Math.max(p[1], 0);
}
