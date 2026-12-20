// Everything a student can change, with the opening screen as the defaults.
// Words here follow GLOSSARY.md.

export const FORMS = ["sphere", "cube", "cylinder", "cone"] as const;
export type Form = (typeof FORMS)[number];

export const TECHNIQUES = [
  "hatching",
  "cross-hatching",
  "stippling",
  "blending",
] as const;
export type Technique = (typeof TECHNIQUES)[number];

export const STROKE_DIRECTIONS = ["follow-form", "straight"] as const;
export type StrokeDirection = (typeof STROKE_DIRECTIONS)[number];

export const DISPLAY_MODES = ["shaded", "guide-lines", "overlay"] as const;
export type DisplayMode = (typeof DISPLAY_MODES)[number];

export const MARK_SIZES = ["fine", "medium", "bold"] as const;
export type MarkSize = (typeof MARK_SIZES)[number];

export const LIGHT_PRESETS = ["top-left", "side", "behind"] as const;
export type LightPreset = (typeof LIGHT_PRESETS)[number];

export const FORM_NAMES: Record<Form, string> = {
  sphere: "Sphere",
  cube: "Cube",
  cylinder: "Cylinder",
  cone: "Cone",
};

export const TECHNIQUE_NAMES: Record<Technique, string> = {
  hatching: "Hatching",
  "cross-hatching": "Cross-hatching",
  stippling: "Stippling",
  blending: "Blending",
};

export const STROKE_DIRECTION_NAMES: Record<StrokeDirection, string> = {
  "follow-form": "Follow form",
  straight: "Straight",
};

export const DISPLAY_MODE_NAMES: Record<DisplayMode, string> = {
  shaded: "Shaded",
  "guide-lines": "Guide lines",
  overlay: "Overlay",
};

export const MARK_SIZE_NAMES: Record<MarkSize, string> = {
  fine: "Fine",
  medium: "Medium",
  bold: "Bold",
};

export const LIGHT_PRESET_NAMES: Record<LightPreset, string> = {
  "top-left": "Top-left",
  side: "Side",
  behind: "Behind",
};

/** The Light, in the four numbers students control. */
export interface Light {
  /** Degrees around the form, 0–360 (azimuth). 0° faces the viewer. */
  around: number;
  /** Degrees above the ground, 0–90 (elevation). */
  height: number;
  /** World units from the form's base centre. */
  distance: number;
  /** Percent, 10–100. */
  brightness: number;
}

export const LIGHT_LIMITS = {
  around: { min: 0, max: 360 },
  height: { min: 0, max: 90 },
  distance: { min: 3, max: 12 },
  brightness: { min: 10, max: 100 },
} as const;

/**
 * Around is measured from the viewer: 0° puts the Light between the viewer
 * and the form, and angles grow as the Light swings to the viewer's left.
 */
export const LIGHT_PRESET_VALUES: Record<LightPreset, Light> = {
  "top-left": { around: 55, height: 50, distance: 6, brightness: 80 },
  side: { around: 90, height: 20, distance: 6, brightness: 80 },
  behind: { around: 160, height: 35, distance: 6, brightness: 80 },
};

export interface Settings {
  form: Form;
  technique: Technique;
  strokeDirection: StrokeDirection;
  displayMode: DisplayMode;
  markSize: MarkSize;
  light: Light;
  lightLabels: boolean;
  rotate: boolean;
  compare: boolean;
}

export function defaultSettings(): Settings {
  return {
    form: "sphere",
    technique: "hatching",
    strokeDirection: "follow-form",
    displayMode: "shaded",
    markSize: "medium",
    light: { ...LIGHT_PRESET_VALUES["top-left"] },
    lightLabels: false,
    rotate: false,
    compare: false,
  };
}

/** Which preset (if any) the Light currently matches exactly. */
export function matchingPreset(light: Light): LightPreset | null {
  for (const preset of LIGHT_PRESETS) {
    const p = LIGHT_PRESET_VALUES[preset];
    if (
      p.around === light.around &&
      p.height === light.height &&
      p.distance === light.distance &&
      p.brightness === light.brightness
    ) {
      return preset;
    }
  }
  return null;
}

export function clampLight(light: Light): Light {
  const c = (v: number, k: keyof typeof LIGHT_LIMITS) => {
    const { min, max } = LIGHT_LIMITS[k];
    return Math.min(max, Math.max(min, v));
  };
  return {
    around: (((light.around % 360) + 360) % 360) as number,
    height: c(light.height, "height"),
    distance: c(light.distance, "distance"),
    brightness: c(light.brightness, "brightness"),
  };
}

function pick<T extends string>(
  options: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Reads saved settings, keeping anything valid and defaulting the rest. */
export function parseSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Record<string, unknown>;
  const l = (r.light && typeof r.light === "object" ? r.light : {}) as Record<
    string,
    unknown
  >;
  return {
    // The Pyramid was replaced by the Cone; keep a saved choice of it.
    form: pick(FORMS, r.form === "pyramid" ? "cone" : r.form, d.form),
    technique: pick(TECHNIQUES, r.technique, d.technique),
    strokeDirection: pick(
      STROKE_DIRECTIONS,
      r.strokeDirection,
      d.strokeDirection,
    ),
    displayMode: pick(DISPLAY_MODES, r.displayMode, d.displayMode),
    markSize: pick(MARK_SIZES, r.markSize, d.markSize),
    light: clampLight({
      around: num(l.around, d.light.around),
      height: num(l.height, d.light.height),
      distance: num(l.distance, d.light.distance),
      brightness: num(l.brightness, d.light.brightness),
    }),
    lightLabels: typeof r.lightLabels === "boolean" ? r.lightLabels : false,
    rotate: typeof r.rotate === "boolean" ? r.rotate : false,
    compare: typeof r.compare === "boolean" ? r.compare : false,
  };
}
