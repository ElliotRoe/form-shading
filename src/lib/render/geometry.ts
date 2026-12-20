// Meshes for each Form. The Guide lines themselves are worked out in the
// shader (`formGuides` in shaders.ts, see docs/adr/0001), because they are
// tilted to the viewer and so change as the view turns.

import * as THREE from "three";
import { CONE, CUBE, CYLINDER, SPHERE } from "$lib/domain/forms";
import type { Form } from "$lib/domain/settings";

export interface FormMesh {
  geometry: THREE.BufferGeometry;
  /**
   * How far the guide coordinate runs once around the form, when it wraps:
   * the Cylinder's ±45° helices (2πr/√2) and the Cone's tilted lines. Strokes are rounded to a whole
   * number per turn so they meet at the seam.
   */
  wrap: number | null;
  /** Where the form's body sits, for the outline. */
  centre: THREE.Vector3;
  /** Angle (degrees) above which a fold between faces gets an edge line. */
  edgeAngle: number;
  /**
   * Whether the Outline is drawn as an inside-out copy of the form. The Cube
   * has none: its edge lines draw its Outline too.
   */
  hull: boolean;
}

function sphere(): FormMesh {
  const r = SPHERE.radius;
  const g = new THREE.SphereGeometry(r, 160, 96);
  g.translate(0, r, 0);
  return {
    geometry: g,
    wrap: null,
    centre: new THREE.Vector3(0, r, 0),
    edgeAngle: 90,
    hull: true,
  };
}

function cube(): FormMesh {
  const s = CUBE.side;
  const g = new THREE.BoxGeometry(s, s, s);
  g.translate(0, s / 2, 0);
  return {
    geometry: g,
    wrap: null,
    centre: new THREE.Vector3(0, s / 2, 0),
    edgeAngle: 30,
    hull: false,
  };
}

function cylinder(): FormMesh {
  const { radius: r, height: h } = CYLINDER;
  const g = new THREE.CylinderGeometry(r, r, h, 160, 24);
  g.translate(0, h / 2, 0);
  return {
    geometry: g,
    wrap: (Math.PI * 2 * r) / Math.SQRT2,
    centre: new THREE.Vector3(0, h / 2, 0),
    edgeAngle: 30,
    hull: true,
  };
}

function cone(): FormMesh {
  const { radius: r, height: h } = CONE;
  const g = new THREE.ConeGeometry(r, h, 160, 24);
  g.translate(0, h / 2, 0);
  return {
    geometry: g,
    wrap: Math.PI * 2 * CONE_TWIST,
    centre: new THREE.Vector3(0, h * 0.38, 0),
    edgeAngle: 30,
    hull: true,
  };
}

/**
 * How far round the Cone one guide-line step turns, in world units per
 * radian, so its tilted lines cross the rings at about 45° partway down the
 * side (see formGuides in shaders.ts).
 */
export const CONE_TWIST = CONE.radius * 0.6;

const builders: Record<Form, () => FormMesh> = {
  sphere,
  cube,
  cylinder,
  cone,
};

export function buildForm(form: Form): FormMesh {
  return builders[form]();
}

/**
 * Lines per world unit for a stroke period. Around a wrapping form the count
 * is rounded so the strokes meet at the seam.
 */
export function lineScale(mesh: FormMesh, period: number): number {
  if (mesh.wrap === null) return 1 / period;
  const count = Math.max(4, Math.round(mesh.wrap / period));
  return count / mesh.wrap;
}

/**
 * The folds of a mesh sharper than `angle` degrees, as one band per edge for
 * the edge shader (edgeVertex in shaders.ts): each carries its two ends and
 * the normals of the two faces that meet there. Ends are pushed out from
 * `centre` a hair so the lines win over the faces they sit on.
 */
export function edgeLines(
  geometry: THREE.BufferGeometry,
  angle: number,
  centre: THREE.Vector3,
): THREE.InstancedBufferGeometry {
  const pos = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const count = index ? index.count : pos.count;
  const at = (i: number) =>
    new THREE.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i);
  const key = (v: THREE.Vector3) =>
    `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`;
  const folds = new Map<
    string,
    { a: THREE.Vector3; b: THREE.Vector3; normals: THREE.Vector3[] }
  >();
  for (let t = 0; t < count; t += 3) {
    const v = [at(t), at(t + 1), at(t + 2)];
    const n = new THREE.Vector3()
      .subVectors(v[1], v[0])
      .cross(new THREE.Vector3().subVectors(v[2], v[0]));
    if (n.lengthSq() < 1e-12) continue;
    n.normalize();
    for (let e = 0; e < 3; e++) {
      const p = v[e];
      const q = v[(e + 1) % 3];
      const kp = key(p);
      const kq = key(q);
      if (kp === kq) continue;
      const k = kp < kq ? `${kp}|${kq}` : `${kq}|${kp}`;
      let fold = folds.get(k);
      if (!fold) {
        fold = { a: p, b: q, normals: [] };
        folds.set(k, fold);
      }
      fold.normals.push(n);
    }
  }
  const cos = Math.cos((angle * Math.PI) / 180);
  const start: number[] = [];
  const end: number[] = [];
  const na: number[] = [];
  const nb: number[] = [];
  const out = (v: THREE.Vector3) =>
    v.clone().sub(centre).multiplyScalar(1.004).add(centre);
  for (const { a, b, normals } of folds.values()) {
    if (normals.length !== 2 || normals[0].dot(normals[1]) > cos) continue;
    start.push(...out(a).toArray());
    end.push(...out(b).toArray());
    na.push(...normals[0].toArray());
    nb.push(...normals[1].toArray());
  }
  const g = new THREE.InstancedBufferGeometry();
  // x is the side of the band, y which end.
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute(
    "iStart",
    new THREE.InstancedBufferAttribute(new Float32Array(start), 3),
  );
  g.setAttribute(
    "iEnd",
    new THREE.InstancedBufferAttribute(new Float32Array(end), 3),
  );
  g.setAttribute(
    "iNormalA",
    new THREE.InstancedBufferAttribute(new Float32Array(na), 3),
  );
  g.setAttribute(
    "iNormalB",
    new THREE.InstancedBufferAttribute(new Float32Array(nb), 3),
  );
  g.instanceCount = start.length / 3;
  return g;
}
