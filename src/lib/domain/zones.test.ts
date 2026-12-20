import { describe, expect, it } from "vitest";
import { dot, lightness, normalize } from "./light";
import { FORMS, LIGHT_PRESET_VALUES, type Form, type Light } from "./settings";
import {
  castShadowPoint,
  EYE,
  formDistance,
  zoneLabels,
  zoneReport,
  type ZoneLabel,
} from "./zones";

const topLeft = LIGHT_PRESET_VALUES["top-left"];
const behind = LIGHT_PRESET_VALUES.behind;
const shownZones = (form: Form, light: Light) =>
  zoneLabels(form, light)
    .filter((z) => z.shown >= 0.5)
    .map((z) => z.zone);
const find = (labels: ZoneLabel[], zone: string) =>
  labels.find((z) => z.zone === zone)!;
const facesEye = (z: ZoneLabel) =>
  z.normal === null ||
  dot(
    z.normal,
    normalize([EYE[0] - z.point[0], EYE[1] - z.point[1], EYE[2] - z.point[2]]),
  ) > 0;
const lit = (z: ZoneLabel, light: Light) =>
  lightness(z.point, z.normal!, light, EYE);

describe("Light zones on Curved forms", () => {
  it("names all five on a sphere lit from the top-left", () => {
    expect(shownZones("sphere", topLeft).sort()).toEqual(
      [
        "cast-shadow",
        "core-shadow",
        "highlight",
        "midtone",
        "reflected-light",
      ].sort(),
    );
  });

  it("gives the Cylinder and Cone the Curved-form zones, not faces", () => {
    for (const form of ["cylinder", "cone"] as const) {
      const zones = shownZones(form, topLeft);
      expect(zones, form).toContain("highlight");
      expect(zones, form).toContain("core-shadow");
      expect(zones, form).not.toContain("light-face");
    }
  });

  it("puts every dot on a part of the form the fixed view can see", () => {
    for (const form of FORMS) {
      for (const light of Object.values(LIGHT_PRESET_VALUES)) {
        for (const z of zoneLabels(form, light).filter((l) => l.shown >= 0.5)) {
          expect(facesEye(z), `${form} ${z.zone}`).toBe(true);
        }
      }
    }
  });

  it("orders the zones from light to dark, as the drawing does", () => {
    for (const form of ["sphere", "cylinder", "cone"] as const) {
      const labels = zoneLabels(form, topLeft);
      const hi = lit(find(labels, "highlight"), topLeft);
      const mid = lit(find(labels, "midtone"), topLeft);
      const core = lit(find(labels, "core-shadow"), topLeft);
      expect(hi, form).toBeGreaterThan(mid);
      expect(mid, form).toBeGreaterThan(core);
    }
  });
});

describe("Light zones with the Light behind the form", () => {
  it("doesn't label zones that are round the far side", () => {
    const report = zoneReport("sphere", behind);
    const missing = report.missing.map((m) => m.zone);
    expect(missing).toContain("highlight");
    expect(shownZones("sphere", behind)).not.toContain("highlight");
    // ...and says why.
    expect(report.missing.find((m) => m.zone === "highlight")!.reason).toMatch(
      /far side/,
    );
  });

  it("still labels the Core shadow and Cast shadow", () => {
    const zones = shownZones("sphere", behind);
    expect(zones).toContain("core-shadow");
    expect(zones).toContain("cast-shadow");
  });

  it("puts the Reflected light where it is lighter than the Core shadow", () => {
    for (const form of ["sphere", "cylinder", "cone"] as const) {
      for (const light of [behind, topLeft, LIGHT_PRESET_VALUES.side]) {
        const labels = zoneLabels(form, light);
        const refl = labels.find((z) => z.zone === "reflected-light");
        if (!refl || refl.shown < 0.5) continue;
        const core = find(labels, "core-shadow");
        expect(lit(refl, light), `${form}`).toBeGreaterThan(
          lit(core, light) + 0.04,
        );
      }
    }
  });
});

describe("Light zones on the Cube", () => {
  it("names faces instead of the Highlight and Core shadow", () => {
    const zones = shownZones("cube", topLeft);
    expect(zones).toContain("light-face");
    expect(zones).toContain("shadow-face");
    expect(zones).not.toContain("highlight");
    expect(zones).not.toContain("core-shadow");
  });

  it("puts Reflected light low on the Shadow face", () => {
    const labels = zoneLabels("cube", topLeft);
    expect(find(labels, "reflected-light").point[1]).toBeLessThan(
      find(labels, "shadow-face").point[1],
    );
  });
});

describe("Cast shadow dot", () => {
  it("sits on the ground just past the form, where the fixed view sees it", () => {
    for (const form of FORMS) {
      for (const light of Object.values(LIGHT_PRESET_VALUES)) {
        const cast = zoneLabels(form, light).find(
          (z) => z.zone === "cast-shadow",
        );
        if (!cast) continue;
        expect(cast.point[1], form).toBeLessThan(0.05);
        const gap = formDistance(form, cast.point);
        expect(gap, `${form} off the form`).toBeGreaterThan(0.02);
        expect(gap, `${form} near the form`).toBeLessThan(1.2);
      }
    }
  });

  it("falls away from the Light", () => {
    const cast = find(zoneLabels("sphere", topLeft), "cast-shadow").point;
    const light = [
      Math.sin(((35 - topLeft.around) * Math.PI) / 180),
      Math.cos(((35 - topLeft.around) * Math.PI) / 180),
    ];
    expect(cast[0] * light[0] + cast[2] * light[1]).toBeLessThan(0);
  });

  it("is missing, with a reason, when the Light is straight overhead", () => {
    const report = zoneReport("sphere", { ...topLeft, height: 90 });
    expect(report.labels.map((z) => z.zone)).not.toContain("cast-shadow");
    expect(report.missing.map((m) => m.zone)).toContain("cast-shadow");
  });
});

describe("label dots stay put", () => {
  it("are the same every time for the same Light", () => {
    for (const form of FORMS) {
      expect(zoneLabels(form, topLeft)).toEqual(zoneLabels(form, topLeft));
    }
  });

  it("slide smoothly as the Light moves round a sphere", () => {
    for (const height of [20, 50, 75]) {
      let last = zoneLabels("sphere", { ...topLeft, around: 0, height });
      for (let around = 3; around <= 360; around += 3) {
        const next = zoneLabels("sphere", { ...topLeft, around, height });
        for (const z of next) {
          const before = last.find((l) => l.zone === z.zone);
          // Only zones clearly on show matter; faint ones are faded out.
          // The Cast shadow has its own test below.
          if (!before || z.shown < 0.5 || before.shown < 0.5) continue;
          if (z.zone === "cast-shadow") continue;
          const moved = Math.hypot(
            z.point[0] - before.point[0],
            z.point[1] - before.point[1],
            z.point[2] - before.point[2],
          );
          expect(
            moved,
            `${z.zone} at ${around}°, height ${height}°`,
          ).toBeLessThan(0.25);
        }
        last = next;
      }
    }
  }, 30000);

  it("slides the Cast shadow dot smoothly as the Light circles a sphere", () => {
    // With the Light close behind the viewer (Around within 30° of 0) the
    // shadow hides behind the form and peeks out on both sides, so its dot
    // may cross over (the page glides it); everywhere else it slides.
    let last = castShadowPoint("sphere", { ...topLeft, around: 30 }).point;
    for (let around = 32; around <= 330; around += 2) {
      const next = castShadowPoint("sphere", { ...topLeft, around }).point;
      if (last && next) {
        expect(
          Math.hypot(next[0] - last[0], next[2] - last[2]),
          `at ${around}°`,
        ).toBeLessThan(0.2);
      }
      last = next;
    }
  }, 30000);
});
