// What the page shows for the moment, not remembered between visits: which
// Light paths are on show, whether the controls are hidden, and the technique
// thumbnails once drawn.

import { strokeSwatch } from "$lib/ui/strokeSwatches";
import type { StrokeDirection, Technique } from "$lib/domain/settings";

/**
 * Hide controls: everything but the drawing is hidden (the header stays).
 * Not saved, so a reload starts with the controls showing.
 */
export const view = $state({ controlsHidden: false });

/** A Light path: the way the Light moves as one of its sliders changes. */
export type LightPath = "around" | "height" | "distance";

export interface LightPaths {
  around: boolean;
  height: boolean;
  distance: boolean;
}

/**
 * Each reason a path is on show (a slider hovered, focused or dragged, the
 * bulb dragged), so one ending doesn't hide a path another still needs.
 */
const reasons: Record<string, LightPath[]> = $state({});

export function showLightPaths(reason: string, paths: LightPath[]) {
  reasons[reason] = paths;
}

export function hideLightPaths(reason: string) {
  delete reasons[reason];
}

export function lightPathsShown(): LightPaths {
  const all = Object.values(reasons).flat();
  return {
    around: all.includes("around"),
    height: all.includes("height"),
    distance: all.includes("distance"),
  };
}

/**
 * Swatches for the side panel, as image URLs: a close-up of each shading
 * technique drawn by the real shaders (once per visit, when the drawing
 * first starts), and a drawn ball for each Stroke direction.
 */
export const thumbnails: {
  techniques: Partial<Record<Technique, string>>;
  strokes: Partial<Record<StrokeDirection, string>>;
} = $state({
  techniques: {},
  strokes: {
    "follow-form": strokeSwatch("follow-form"),
    straight: strokeSwatch("straight"),
  },
});
