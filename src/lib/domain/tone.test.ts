import { describe, expect, it } from "vitest";
import {
  blendDarkness,
  CAST_SHADOW_FAR,
  CAST_SHADOW_NEAR,
  deepestStrokes,
  FORM_TONE_MAX,
  formOcclusion,
  groundTone,
  OUTLINE_CONTACT_LIT,
  OUTLINE_DARKEST,
  OUTLINE_PLAIN,
  outlineWidth,
  stippleDensity,
  stippleGrowth,
  strokeLayers,
  toneFromLightness,
  VALUE_SCALE_STEPS,
} from "./tone";

describe("toneFromLightness", () => {
  it("leaves the brightest spots as bare paper", () => {
    expect(toneFromLightness(1)).toBe(0);
    expect(toneFromLightness(1.4)).toBe(0);
  });

  it("is darkest with no light, but leaves darker tones for the shadows on the ground", () => {
    expect(toneFromLightness(0)).toBe(FORM_TONE_MAX);
    expect(FORM_TONE_MAX).toBeLessThan(CAST_SHADOW_NEAR);
  });

  it("keeps well-lit areas bare, like the white lit side in the handouts", () => {
    expect(toneFromLightness(0.9)).toBe(0);
  });

  it("darkens steadily as light drops", () => {
    let last = -1;
    for (let l = 0.85; l >= 0; l -= 0.1) {
      const t = toneFromLightness(l);
      expect(t).toBeGreaterThan(last);
      last = t;
    }
  });
});

describe("strokeLayers", () => {
  it("gives Hatching one set of strokes", () => {
    expect(strokeLayers("hatching", 0.5)).toHaveLength(1);
  });

  it("draws no strokes on bare paper", () => {
    expect(strokeLayers("hatching", 0)).toEqual([0]);
    expect(strokeLayers("cross-hatching", 0)).toEqual([0, 0, 0]);
  });

  it("adds Cross-hatching sets one at a time as the tone darkens", () => {
    const light = strokeLayers("cross-hatching", 0.3);
    expect(light[0]).toBeGreaterThan(0);
    expect(light[1]).toBe(0);
    expect(light[2]).toBe(0);

    const mid = strokeLayers("cross-hatching", 0.6);
    expect(mid[1]).toBeGreaterThan(0);
    expect(mid[2]).toBe(0);

    const dark = strokeLayers("cross-hatching", 0.95);
    expect(dark.every((s) => s > 0)).toBe(true);
  });

  it("keeps every set at full strength in the darkest tone", () => {
    expect(strokeLayers("cross-hatching", 1)).toEqual([1, 1, 1]);
    expect(strokeLayers("hatching", 1)).toEqual([1]);
  });

  it("has no strokes for Stippling or Blending", () => {
    expect(strokeLayers("stippling", 0.7)).toEqual([]);
    expect(strokeLayers("blending", 0.7)).toEqual([]);
  });
});

describe("stippleDensity", () => {
  it("places no dots on bare paper", () => {
    expect(stippleDensity(0)).toBe(0);
  });

  it("packs dots closer as the tone darkens", () => {
    let last = -1;
    for (let t = 0.1; t <= 1; t += 0.1) {
      expect(stippleDensity(t)).toBeGreaterThan(last);
      last = stippleDensity(t);
    }
  });

  it("leaves paper between the dots in the light and middle tones", () => {
    expect(stippleDensity(0.5)).toBeLessThan(0.5);
    expect(stippleGrowth(0.5)).toBe(0);
  });

  it("fills every site with merging dots in the darkest tone", () => {
    expect(stippleDensity(1)).toBe(1);
    expect(stippleGrowth(1)).toBeGreaterThan(0.3);
  });
});

describe("blendDarkness", () => {
  it("runs from bare paper to the deepest graphite", () => {
    expect(blendDarkness(0)).toBe(0);
    expect(blendDarkness(1)).toBe(1);
    expect(blendDarkness(0.5)).toBeLessThan(blendDarkness(0.9));
  });

  it("hits the teacher's values", () => {
    // Share of paper white left: soft graphite (0.035) laid over paper
    // (0.957) at the Blending darkness.
    const value = (tone: number) =>
      1 - blendDarkness(tone) * (1 - 0.035 / 0.957);
    // A Midtone face half turned to the Light is about tone 0.34.
    expect(value(0.34)).toBeGreaterThan(0.5);
    expect(value(0.34)).toBeLessThan(0.66);
    // Core shadow about 15%, Cast shadow by the form 8–10%, its far end
    // 25–30%, Occlusion shadow darkest of all.
    const core = value(toneFromLightness(0.04));
    expect(core).toBeGreaterThan(0.12);
    expect(core).toBeLessThan(0.18);
    expect(value(CAST_SHADOW_NEAR)).toBeGreaterThan(0.06);
    expect(value(CAST_SHADOW_NEAR)).toBeLessThan(0.11);
    expect(value(CAST_SHADOW_FAR)).toBeGreaterThan(0.22);
    expect(value(CAST_SHADOW_FAR)).toBeLessThan(0.31);
    expect(value(groundTone(1, 0, 1))).toBeLessThan(0.05);
  });
});

describe("VALUE_SCALE_STEPS", () => {
  it("runs from lightest to darkest", () => {
    expect(VALUE_SCALE_STEPS[0]).toBe(0);
    expect(VALUE_SCALE_STEPS.at(-1)).toBe(1);
    expect([...VALUE_SCALE_STEPS].sort()).toEqual(VALUE_SCALE_STEPS);
  });
});

describe("groundTone", () => {
  it("is bare paper in full light away from the form", () => {
    expect(groundTone(0, 2, 1)).toBe(0);
  });

  it("is darkest in the Occlusion shadow, right where the form touches the ground", () => {
    expect(groundTone(1, 0, 1)).toBe(1);
    expect(groundTone(1, 0, 1)).toBeGreaterThan(groundTone(1, 0.8, 1));
  });

  it("falls off smoothly from the contact out along the Cast shadow, with no seam", () => {
    let last = groundTone(1, 0, 1);
    for (let d = 0.01; d <= 3.2; d += 0.01) {
      const t = groundTone(1, d, 1);
      expect(t).toBeLessThanOrEqual(last + 1e-12);
      // No step big enough to read as an edge.
      expect(last - t).toBeLessThan(0.03);
      last = t;
    }
    expect(groundTone(1, 3.2, 1)).toBeCloseTo(CAST_SHADOW_FAR);
  });

  it("is only a thin line hugging the base where no Cast shadow falls", () => {
    expect(groundTone(0, 0, 1)).toBe(1);
    expect(groundTone(0, 0.02, 1)).toBeGreaterThan(0.3);
    expect(groundTone(0, 0.04, 1)).toBe(0);
    expect(groundTone(0, 0.3, 1)).toBe(0);
  });

  it("spreads the Occlusion shadow with the form's size", () => {
    expect(groundTone(1, 0.3, 1)).toBeGreaterThan(groundTone(1, 0.3, 0.6));
  });
});

describe("the order of the darks", () => {
  it("runs Occlusion shadow, Cast shadow by the form, Core shadow, Reflected light", () => {
    const occlusion = groundTone(1, 0, 1);
    // Just past the Occlusion shadow's reach.
    const castNear = groundTone(1, 0.6, 1);
    const core = toneFromLightness(0.04);
    const reflected = toneFromLightness(0.25);
    expect(occlusion).toBeGreaterThan(castNear);
    expect(castNear).toBeGreaterThan(core);
    expect(core).toBeGreaterThan(reflected);
  });

  it("gives the deepest darks the densest strokes", () => {
    // The darkest Core shadow keeps the room light floor (0.04).
    expect(deepestStrokes(toneFromLightness(0.04))).toBeLessThan(0.02);
    expect(deepestStrokes(CAST_SHADOW_NEAR)).toBeGreaterThan(0.4);
    expect(deepestStrokes(1)).toBe(1);
  });
});

describe("formOcclusion", () => {
  it("is full where the form meets the ground", () => {
    expect(formOcclusion(0, 1, -0.5)).toBe(1);
    expect(formOcclusion(0, 1, 0.8)).toBe(1);
  });

  it("is only a thin contact line on the lit side", () => {
    expect(formOcclusion(0.04, 1, 0.8)).toBe(0);
    expect(formOcclusion(0.04, 1, -0.5)).toBeGreaterThan(0.5);
  });

  it("is gone a little way up the form, leaving room for Reflected light", () => {
    expect(formOcclusion(0.6, 1, -0.5)).toBe(0);
    expect(formOcclusion(0.2, 1, -0.5)).toBeGreaterThan(
      formOcclusion(0.4, 1, -0.5),
    );
  });
});

describe("outlineWidth", () => {
  it("is twice the plain width on the darkest edge", () => {
    expect(outlineWidth(1, 2)).toBeCloseTo(OUTLINE_DARKEST);
    expect(OUTLINE_DARKEST).toBeCloseTo(2 * OUTLINE_PLAIN);
  });

  it("is gone where the edge is a Highlight", () => {
    expect(outlineWidth(0, 2)).toBe(0);
    expect(outlineWidth(0.08, 2)).toBe(0);
  });

  it("thins smoothly toward the Light, with no steps", () => {
    let last = outlineWidth(0, 2);
    for (let t = 0.01; t <= 1; t += 0.01) {
      const w = outlineWidth(t, 2);
      expect(w).toBeGreaterThanOrEqual(last);
      expect(w - last).toBeLessThan(0.1);
      last = w;
    }
  });

  it("stays full where the form meets the ground on the shadow side", () => {
    expect(outlineWidth(0, 0)).toBeCloseTo(OUTLINE_DARKEST);
    expect(outlineWidth(0, 0, -0.3)).toBeCloseTo(OUTLINE_DARKEST);
  });

  it("is only the thin contact line along the ground on the lit side", () => {
    expect(outlineWidth(0, 0, 0.8)).toBeCloseTo(OUTLINE_CONTACT_LIT);
    expect(outlineWidth(0, 0, 0.8)).toBeLessThan(OUTLINE_PLAIN);
    // It widens smoothly as the base turns into shadow.
    let last = outlineWidth(0, 0, 0.8);
    for (let nl = 0.8; nl >= -0.2; nl -= 0.02) {
      const w = outlineWidth(0, 0, nl);
      expect(w).toBeGreaterThanOrEqual(last - 1e-9);
      expect(w - last).toBeLessThan(0.2);
      last = w;
    }
  });
});
