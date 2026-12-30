export type ThemeMode = "system" | "light" | "dark";
export interface Preferences { mode: ThemeMode; sound: boolean; haptic: boolean }

const prefix = "jaybox:v1:";
const memory = new Map<string, unknown>();
let storageWarningShown = false;
export function read(key: string): unknown {
  if (memory.has(key)) return memory.get(key);
  try { return wx.getStorageSync(prefix + key); }
  catch { return undefined; }
}

export function write(key: string, value: unknown): void {
  memory.set(key, value);
  try { wx.setStorageSync(prefix + key, value); }
  catch {
    if (!storageWarningShown) {
      storageWarningShown = true;
      wx.showToast({ title: "存储空间不足，本次进度仅保留在内存", icon: "none" });
    }
  }
}

export function preferences(): Preferences {
  const saved = (read("preferences") || {}) as Partial<Preferences>;
  return {
    mode: saved.mode === "dark" || saved.mode === "light" ? saved.mode : "system",
    sound: saved.sound === true,
    haptic: saved.haptic !== false
  };
}

let click: WechatMiniprogram.InnerAudioContext | undefined;
export function feedback(withSound = true): void {
  const prefs = preferences();
  if (prefs.haptic && wx.vibrateShort) wx.vibrateShort({ type: "light", fail() {} });
  if (withSound && prefs.sound && wx.createInnerAudioContext) {
    if (!click) {
      click = wx.createInnerAudioContext();
      click.src = "/assets/tap.wav";
      click.volume = 0.36;
    }
    click.stop();
    click.play();
  }
}
