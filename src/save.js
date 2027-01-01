// Player settings, kept in localStorage.
const SETTINGS_KEY = 'turbotour.settings.v1'; // the game's first name; kept so nobody loses their settings

// Falls back to memory when storage is blocked (private windows, embedded frames).
const memory = new Map();
export const store = {
  get(k) {
    try { const v = localStorage.getItem(k); if (v != null) return v; } catch { /* blocked */ }
    return memory.get(k) ?? null;
  },
  set(k, v) {
    memory.set(k, v);
    try { localStorage.setItem(k, v); return true; } catch { return false; }
  },
};

const fresh = {
  quality: 'auto', master: 0.8, music: 0.45, sfx: 0.9, units: 'kmh', touch: 'slide', autoGas: true,
  tiltSens: 1, camera: 0, routeLine: true, mind: true, assist: null, // assist: null = on for touch, off otherwise
};
let kept = null;
try { kept = JSON.parse(store.get(SETTINGS_KEY)); } catch { /* damaged: start again */ }

export const save = {
  settings: { ...fresh, ...kept },
  commitSettings() { store.set(SETTINGS_KEY, JSON.stringify(this.settings)); },
};
