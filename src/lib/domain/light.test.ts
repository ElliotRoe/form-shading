import { describe, expect, it } from "vitest";
import {
  CAMERA_AZIMUTH_DEG,
  dragOnDome,
  lightFromPosition,
  lightness,
  lightPosition,
  lightStrength,
  normalize,
  type Vec3,
} from "./light";
import { LIGHT_PRESET_VALUES, type Light } from "./settings";

const base: Light = { around: 0, height: 0, distance: 6, brightness: 80 };
const DEG = Math.PI / 180;
const eye: Vec3 = [
  10 * Math.sin(CAMERA_AZIMUTH_DEG * DEG),
  4,
  10 * Math.cos(CAMERA_AZIMUTH_DEG * DEG),
];

function close(a: Vec3, b: Vec3) {
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));
}

describe("lightPosition", () => {
  it("puts Around 0° between the viewer and the form", () => {
    const p = lightPosition(base);
    const toEye = Math.atan2(eye[0], eye[2]);
    expect(Math.atan2(p[0], p[2])).toBeCloseTo(toEye, 6);
  });

  it("puts Height 90° straight overhead at the given Distance", () => {
    close(lightPosition({ ...base, height: 90 }), [0, 6, 0]);
  });

  it("keeps the Light at its Distance from the form", () => {
    for (const preset of Object.values(LIGHT_PRESET_VALUES)) {
      const p = lightPosition(preset);
      expect(Math.hypot(...p)).toBeCloseTo(preset.distance, 6);
    }
  });

  it("swings the Light to the viewer's left as Around grows", () => {
    // The viewer's right, on the ground, seen from the eye.
    const forward: Vec3 = [-eye[0], 0, -eye[2]];
    const right: Vec3 = [-forward[2], 0, forward[0]];
    const p = lightPosition({ ...base, around: 90 });
    expect(p[0] * right[0] + p[2] * right[2]).toBeLessThan(0);
  });
});

describe("lightFromPosition", () => {
  it("undoes lightPosition", () => {
    const light: Light = {
      around: 123,
      height: 41,
      distance: 7.5,
      brightness: 60,
    };
    const back = lightFromPosition(lightPosition(light), 60);
    expect(back.around).toBeCloseTo(123, 6);
    expect(back.height).toBeCloseTo(41, 6);
    expect(back.distance).toBeCloseTo(7.5, 6);
  });

  it("wraps Around into 0–360", () => {
    const back = lightFromPosition(lightPosition({ ...base, around: 350 }), 80);
    expect(back.around).toBeCloseTo(350, 6);
  });

  it("never puts the Light below the ground", () => {
    expect(lightFromPosition([3, -2, 3], 80).height).toBe(0);
  });
});

describe("lightStrength", () => {
  it("is 1 at the opening Distance and Brightness", () => {
    expect(lightStrength({ ...base, distance: 6, brightness: 80 })).toBe(1);
  });

  it("fades with Distance, more gently than real light", () => {
    const near = lightStrength({ ...base, distance: 3 });
    const far = lightStrength({ ...base, distance: 12 });
    expect(near).toBeGreaterThan(1);
    expect(far).toBeLessThan(1);
    // Real inverse-square light would drop to a quarter at double distance.
    expect(far).toBeGreaterThan(0.5);
  });

  it("grows with Brightness", () => {
    expect(lightStrength({ ...base, brightness: 100 })).toBeGreaterThan(
      lightStrength({ ...base, brightness: 40 }),
    );
  });
});

describe("lightness", () => {
  const light = LIGHT_PRESET_VALUES["top-left"];
  const centre: Vec3 = [0, 1, 0];
  const lp = lightPosition(light);
  const towardLight = (() => {
    const d: Vec3 = [lp[0] - centre[0], lp[1] - centre[1], lp[2] - centre[2]];
    const l = Math.hypot(...d);
    return d.map((v) => v / l) as Vec3;
  })();

  it("is brightest where the surface faces the Light", () => {
    const p: Vec3 = [
      centre[0] + towardLight[0],
      centre[1] + towardLight[1],
      centre[2] + towardLight[2],
    ];
    const away: Vec3 = towardLight.map((v) => -v) as Vec3;
    const q: Vec3 = [
      centre[0] + away[0],
      centre[1] + away[1],
      centre[2] + away[2],
    ];
    // The far side keeps some bounced light (Reflected light).
    expect(lightness(p, towardLight, light, eye)).toBeGreaterThan(
      lightness(q, away, light, eye) + 0.4,
    );
  });

  it("leaves the turn into shadow darkest, lighter toward the far side", () => {
    // Up high, out of reach of the light bouncing off the ground.
    const at: Vec3 = [0, 3, 0];
    const lp = lightPosition(light);
    const l = normalize([lp[0], lp[1] - 3, lp[2]]);
    // A normal turned just past the Light, and one turned well away.
    const turn = (k: number): Vec3 => {
      const side = normalize([-l[2], 0, l[0]]);
      return normalize([
        side[0] - k * l[0],
        side[1] - k * l[1],
        side[2] - k * l[2],
      ]);
    };
    const core = lightness(at, turn(0.1), light, eye);
    const far = lightness(at, turn(1.5), light, eye);
    expect(far).toBeGreaterThan(core + 0.1);
  });

  it("keeps the shadow side above black thanks to the Room light", () => {
    const down: Vec3 = [0, -1, 0];
    expect(
      lightness([0, 0.05, 0], down, { ...light, height: 80 }, eye),
    ).toBeGreaterThan(0.1);
  });
});

describe("dragOnDome", () => {
  it("lands on the dome", () => {
    const hit = dragOnDome([0, 2, 20], [0, 0, -1], 6, [0, 3, 5]);
    expect(Math.hypot(...hit)).toBeCloseTo(6, 6);
  });

  it("keeps a bulb behind the form behind it", () => {
    const front = dragOnDome([0, 2, 20], [0, 0, -1], 6, [0, 3, 5]);
    const back = dragOnDome([0, 2, 20], [0, 0, -1], 6, [0, 3, -5]);
    expect(front[2]).toBeGreaterThan(0);
    expect(back[2]).toBeLessThan(0);
  });

  it("slides along the dome's edge when the drag misses it", () => {
    const hit = dragOnDome([0, 2, 20], [1, 0, 0], 6, [0, 3, 5]);
    expect(Math.hypot(...hit)).toBeCloseTo(6, 6);
  });

  it("stops at ground level", () => {
    const hit = dragOnDome([0, -1, 20], [0, -0.2, -1], 6, [0, 1, 5]);
    expect(hit[1]).toBeGreaterThanOrEqual(0);
  });
});
