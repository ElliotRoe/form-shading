// The one shared copy of the student's settings, remembered in this browser
// so the drawing comes back the way they left it.

import { browser } from "$app/environment";
import {
  defaultSettings,
  LIGHT_PRESET_VALUES,
  parseSettings,
  type LightPreset,
  type Settings,
} from "$lib/domain/settings";

const STORAGE_KEY = "shading-forms:settings:v1";

function load(): Settings {
  if (!browser) return defaultSettings();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseSettings(JSON.parse(raw)) : defaultSettings();
  } catch {
    return defaultSettings();
  }
}

// Starts at the defaults so the prerendered page and the first client render
// match; restoreSettings() brings back the saved copy once the page is live.
export const settings: Settings = $state(defaultSettings());
let restored = false;

export function restoreSettings() {
  Object.assign(settings, load());
  restored = true;
}

export function saveSettings() {
  if (!browser || !restored) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Private windows and full storage: the app still works, it just forgets.
  }
}

export function applyPreset(preset: LightPreset) {
  Object.assign(settings.light, LIGHT_PRESET_VALUES[preset]);
}

export function resetSettings() {
  Object.assign(settings, defaultSettings());
}
