import { describe, expect, it } from "vitest";
import {
  defaultSettings,
  LIGHT_PRESET_VALUES,
  matchingPreset,
  parseSettings,
} from "./settings";

describe("defaultSettings", () => {
  it("opens on a sphere, Hatching, Follow form, Shaded, Light top-left", () => {
    const s = defaultSettings();
    expect(s.form).toBe("sphere");
    expect(s.technique).toBe("hatching");
    expect(s.strokeDirection).toBe("follow-form");
    expect(s.displayMode).toBe("shaded");
    expect(s.markSize).toBe("medium");
    expect(matchingPreset(s.light)).toBe("top-left");
    expect(s.lightLabels).toBe(false);
    expect(s.rotate).toBe(false);
    expect(s.compare).toBe(false);
  });
});

describe("parseSettings", () => {
  it("falls back to defaults for missing or broken data", () => {
    expect(parseSettings(null)).toEqual(defaultSettings());
    expect(parseSettings("nope")).toEqual(defaultSettings());
    expect(parseSettings({ form: "torus", technique: 3 })).toEqual(
      defaultSettings(),
    );
  });

  it("turns a saved Pyramid into the Cone that replaced it", () => {
    expect(parseSettings({ form: "pyramid" }).form).toBe("cone");
  });

  it("keeps valid saved choices", () => {
    const s = parseSettings({
      form: "cylinder",
      technique: "stippling",
      markSize: "bold",
      lightLabels: true,
      light: { around: 200, height: 30, distance: 9, brightness: 50 },
    });
    expect(s.form).toBe("cylinder");
    expect(s.technique).toBe("stippling");
    expect(s.markSize).toBe("bold");
    expect(s.lightLabels).toBe(true);
    expect(s.light).toEqual({
      around: 200,
      height: 30,
      distance: 9,
      brightness: 50,
    });
  });

  it("clamps a saved Light into range", () => {
    const s = parseSettings({
      light: { around: -30, height: 120, distance: 50, brightness: 0 },
    });
    expect(s.light).toEqual({
      around: 330,
      height: 90,
      distance: 12,
      brightness: 10,
    });
  });
});

describe("matchingPreset", () => {
  it("names the preset the Light matches, or none", () => {
    expect(matchingPreset({ ...LIGHT_PRESET_VALUES.side })).toBe("side");
    expect(matchingPreset({ ...LIGHT_PRESET_VALUES.side, height: 21 })).toBe(
      null,
    );
  });
});
