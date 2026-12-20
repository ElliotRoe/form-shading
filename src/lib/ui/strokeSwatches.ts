// The Stroke direction swatches: a ball lit from the top left, its shadow
// side hatched either in curves that wrap round it (Follow form) or in
// parallel diagonals (Straight). Drawn as SVG, since in a close-up of the
// drawing both kinds of stroke look nearly straight.

import type { StrokeDirection } from "../domain/settings";

const SIZE = 60;
const C = 30;
const R = 25;
const STEP = 3.4;
const INK = "#2f2f35";

/** Strokes for one direction, as SVG path data. */
function strokes(direction: StrokeDirection): string {
  const parts: string[] = [];
  if (direction === "follow-form") {
    // Bands round the ball, like lines of latitude seen from a little above:
    // each bows down by more the wider it is.
    for (let y = C - R + 2; y < C + R; y += STEP) {
      const w = Math.sqrt(R * R - (y - C) ** 2);
      const bow = 0.42 * w;
      parts.push(
        `M${(C - w).toFixed(1)} ${y.toFixed(1)}Q${C} ${(y + bow).toFixed(1)} ${(C + w).toFixed(1)} ${y.toFixed(1)}`,
      );
    }
  } else {
    for (let k = -2 * R; k <= 2 * R; k += STEP) {
      // Lines running from bottom left to top right.
      parts.push(`M${C + k - R} ${C + R}L${C + k + R} ${C - R}`);
    }
  }
  return parts.join("");
}

function svg(direction: StrokeDirection): string {
  // The shadow side: the ball, less a circle shifted toward the Light.
  const shadow = `<mask id="s"><circle cx="${C}" cy="${C}" r="${R}" fill="#fff"/><circle cx="${C - 14}" cy="${C - 16}" r="${R + 4}" fill="#000"/></mask>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">`,
    `<defs>${shadow}</defs>`,
    `<rect width="${SIZE}" height="${SIZE}" fill="#f4f1ea"/>`,
    `<path d="${strokes(direction)}" fill="none" stroke="${INK}" stroke-width="1.15" stroke-linecap="round" mask="url(#s)"/>`,
    `<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="${INK}" stroke-width="1.6"/>`,
    `</svg>`,
  ].join("");
}

/** The swatch for a Stroke direction, as an image URL. */
export function strokeSwatch(direction: StrokeDirection): string {
  return `data:image/svg+xml,${encodeURIComponent(svg(direction))}`;
}
