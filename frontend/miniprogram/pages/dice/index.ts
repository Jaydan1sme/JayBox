import { DieOrientation, DiceRoll, ShakeDetector, newRoll, pipLayouts, validCount } from "../../games/dice";
import { feedback, preferences, read, write } from "../../services/local";
import { themeBehavior } from "../../services/theme";
import { loadTexture, replaceTexture, chooseTexture, Texture } from "../../services/dice-texture";

const counts = [1, 2, 3, 4, 5, 6];
const positions = Array.from({ length: 9 }, (_, i) => i);
const storageKey = "dice-settings";
const rollDuration = 920;
const cupWidth = 300;
const cupHeight = 320;
const rackHeight = 162;
const openTravel = 180;
const trayVerticalClearance = 68;
const sides: (keyof DieOrientation)[] = ["top", "bottom", "front", "back", "left", "right"];
const palettes = [
  { key: "graphite", label: "墨灰" },
  { key: "forest", label: "墨绿" },
  { key: "ocean", label: "雾蓝灰" },
  { key: "umber", label: "暖棕" }
] as const;
type Palette = typeof palettes[number]["key"];
interface Settings { count: number; cup: boolean; shake: boolean; palette: Palette }
const defaultSettings: Settings = { count: 5, cup: true, shake: false, palette: "ocean" };

function validPalette(value: unknown): value is Palette {
  return palettes.some(({ key }) => key === value);
}

function settings(): Settings {
  const saved = (read(storageKey) || {}) as Partial<Settings>;
  return {
    count: validCount(saved.count) ? saved.count : defaultSettings.count,
    cup: saved.cup !== false,
    shake: saved.shake === true,
    palette: validPalette(saved.palette) ? saved.palette : defaultSettings.palette
  };
}

function present(roll: DiceRoll | null, count: number) {
  const covered = !!roll?.covered;
  return {
    covered,
    rolled: !!roll,
    faces: Array.from({ length: count }, (_, slot) => {
      const pose = roll?.orientations[slot];
      const surfaces = pose ? sides.map(side => {
        const value = pose[side];
        const layout = pipLayouts[value - 1];
        return { side, value, pips: positions.map(i => ({ i, on: layout.includes(i) })) };
      }) : [];
      return { slot, number: pose?.top || 0, surfaces };
    })
  };
}

Page({
  behaviors: [themeBehavior],
  data: {
    counts, palettes, prefs: defaultSettings,
    rolling: false, rollDuration, stageUnit: 0.8, cupWidth, cupHeight, rackHeight,
    sound: false, lift: 0, reveal: 0, lifting: false,
    settingsOpen: false, texture: "", texturePreview: "", ...present(null, defaultSettings.count)
  },
  current: null as DiceRoll | null,
  timer: 0,
  liftStart: null as { id: number; x: number; y: number } | null,
  travel: 0,
  pendingTexture: null as Texture | null,
  selectingTexture: false,
  unloaded: false,
  rollAudio: null as WechatMiniprogram.InnerAudioContext | null,
  active: false,
  sensor: null as WechatMiniprogram.OnAccelerometerChangeCallback | null,
  onLoad() {
    const prefs = settings();
    const window = wx.getWindowInfo?.();
    this.sizeStage((window?.windowWidth || 390) - 24, (window?.windowHeight || 780) - 205);
    this.setData({ prefs, texture: loadTexture(), ...present(null, prefs.count) });
  },
  onReady() { this.measureStage(); },
  onResize() { this.measureStage(); },
  measureStage() {
    wx.createSelectorQuery().select(".tray").boundingClientRect().exec(results => {
      const tray = results[0] as WechatMiniprogram.BoundingClientRectCallbackResult | null;
      if (!this.unloaded && tray && tray.width > 0 && tray.height > 0) {
        this.sizeStage(tray.width, tray.height);
      }
    });
  },
  sizeStage(width: number, height: number) {
    // Fit the cup and its full lift, leaving room for the caption and tray rim.
    const stageUnit = Math.min(width * 0.75 / cupWidth,
      Math.max(1, height - trayVerticalClearance) / (cupHeight + openTravel));
    this.travel = stageUnit * openTravel;
    this.liftStart = null;
    const open = this.current?.cup && !this.current.covered;
    this.setData({ stageUnit, lifting: false, ...this.cupPosition(open ? this.travel : 0) });
  },
  onShow() {
    this.active = true;
    this.setData({ sound: preferences().sound });
    this.syncSensor();
  },
  onHide() {
    this.suspend();
  },
  onUnload() {
    this.unloaded = true;
    this.suspend();
    this.rollAudio?.destroy();
    this.rollAudio = null;
  },
  suspend() {
    this.active = false;
    this.syncSensor();
    clearTimeout(this.timer);
    this.rollAudio?.stop();
    if (this.current?.cup) this.current = { ...this.current, covered: true };
    this.liftStart = null;
    this.setData({ rolling: false, ...this.cupPosition(0), lifting: false,
      ...present(this.current, this.data.prefs.count) });
  },
  syncSensor() {
    if (!this.active || this.data.settingsOpen || !this.data.prefs.shake) {
      if (this.sensor) {
        wx.offAccelerometerChange(this.sensor as unknown as WechatMiniprogram.OffAccelerometerChangeCallback);
        this.sensor = null;
        wx.stopAccelerometer({});
      }
      return;
    }
    if (this.sensor) return;
    const detector = new ShakeDetector();
    const listener: WechatMiniprogram.OnAccelerometerChangeCallback = ({ x, y, z }) => {
      if (this.sensor === listener && this.active && detector.sample(x, y, z, Date.now())) this.roll();
    };
    this.sensor = listener;
    wx.onAccelerometerChange(listener);
    wx.startAccelerometer({
      interval: "game",
      fail: () => {
        if (this.sensor !== listener) return;
        this.updatePrefs({ shake: false });
        wx.showToast({ title: "当前设备无法摇动感应，请点击掷骰", icon: "none" });
      }
    });
  },
  updatePrefs(changes: Partial<Settings>) {
    const prefs = { ...this.data.prefs, ...changes };
    write(storageKey, prefs);
    this.setData(this.data.rolling ? { prefs } : { prefs, ...present(this.current, prefs.count) });
    this.syncSensor();
  },
  chooseCount(event: WechatMiniprogram.TouchEvent) {
    const count = Number(event.currentTarget.dataset.count);
    if (!validCount(count) || count === this.data.prefs.count || this.data.rolling) return;
    this.current = null;
    this.cancelLift();
    this.updatePrefs({ count });
  },
  chooseMode(event: WechatMiniprogram.TouchEvent) {
    const cup = event.currentTarget.dataset.mode === "cup";
    if (cup === this.data.prefs.cup || this.data.rolling) return;
    this.cancelLift();
    if (this.current) this.current = { ...this.current, cup, covered: cup };
    this.updatePrefs({ cup });
  },
  choosePalette(event: WechatMiniprogram.TouchEvent) {
    const palette = event.currentTarget.dataset.palette;
    if (validPalette(palette) && palette !== this.data.prefs.palette) this.updatePrefs({ palette });
  },
  openSettings() {
    if (this.data.rolling) return;
    this.cancelLift();
    this.setData({ settingsOpen: true });
    this.syncSensor();
  },
  closeSettings() {
    this.pendingTexture = null;
    this.setData({ settingsOpen: false, texturePreview: "" });
    this.syncSensor();
  },
  noop() {},
  async selectTexture() {
    if (this.selectingTexture) return;
    this.selectingTexture = true;
    try {
      const image = await chooseTexture();
      if (image && !this.unloaded && this.data.settingsOpen) {
        this.pendingTexture = image;
        this.setData({ texturePreview: image.path });
      }
    } catch {
      if (!this.unloaded) wx.showToast({ title: "请选择 5 MB 以内的 PNG 或 JPEG", icon: "none" });
    } finally {
      this.selectingTexture = false;
    }
  },
  applyTexture() {
    if (this.pendingTexture) this.updateTexture(this.pendingTexture);
  },
  resetTexture() { this.updateTexture(null); },
  hideBrokenTexture() { this.setData({ texture: "" }); },
  updateTexture(image: Texture | null) {
    try {
      const texture = replaceTexture(image);
      this.pendingTexture = null;
      this.setData({ texture, texturePreview: "" });
    } catch {
      wx.showToast({ title: "无法保存贴图，请重试", icon: "none" });
    }
  },
  toggleSetting(event: WechatMiniprogram.SwitchChange) {
    const key = event.currentTarget.dataset.key;
    if (key === "shake") this.updatePrefs({ shake: event.detail.value });
  },
  changeSound(event: WechatMiniprogram.SwitchChange) {
    const sound = event.detail.value;
    write("preferences", { ...preferences(), sound });
    this.setData({ sound });
    if (!sound) this.rollAudio?.stop();
  },
  playRollSound() {
    if (!preferences().sound || !wx.createInnerAudioContext) return;
    if (!this.rollAudio) {
      this.rollAudio = wx.createInnerAudioContext();
      this.rollAudio.src = "/assets/dice-roll.wav";
      this.rollAudio.volume = 0.75;
    }
    this.rollAudio.stop();
    this.rollAudio.play();
  },
  roll() {
    if (!this.active || this.data.rolling || this.data.settingsOpen) return;
    const { count, cup } = this.data.prefs;
    this.cancelLift();
    this.current = newRoll(count, cup);
    this.setData({ rolling: true, ...present(this.current, count), ...this.cupPosition(0) });
    feedback(false);
    this.playRollSound();
    this.timer = setTimeout(() => {
      this.setData({ rolling: false, ...present(this.current, count) });
    }, rollDuration);
  },
  startLift(event: WechatMiniprogram.TouchEvent) {
    if (!this.current?.cup || this.data.rolling || this.liftStart || event.touches.length !== 1) return;
    const touch = event.touches[0];
    this.liftStart = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
    this.setData({ lifting: true });
  },
  moveLift(event: WechatMiniprogram.TouchEvent) {
    const start = this.liftStart;
    const touch = event.touches.find(point => point.identifier === start?.id);
    if (!start || !touch) return;
    const vertical = start.y - touch.clientY;
    if (Math.abs(touch.clientX - start.x) > Math.max(24, Math.abs(vertical))) {
      this.cancelLift();
      return;
    }
    const origin = this.current?.covered ? 0 : this.travel;
    this.setData(this.cupPosition(origin + vertical));
  },
  endLift(event?: WechatMiniprogram.TouchEvent) {
    const start = this.liftStart;
    if (!start || !this.current?.cup || event?.touches.some(point => point.identifier === start.id)) return;
    const end = event?.changedTouches?.find(point => point.identifier === start.id);
    const origin = this.current.covered ? 0 : this.travel;
    const delta = end ? start.y - end.clientY : this.data.lift - origin;
    if (end && Math.abs(end.clientX - start.x) > Math.max(24, Math.abs(delta))) {
      this.cancelLift();
      return;
    }
    const threshold = this.travel * 0.32;
    const covered = this.current.covered ? delta < threshold : delta <= -threshold;
    const changed = covered !== this.current.covered;
    this.current = { ...this.current, covered };
    this.liftStart = null;
    this.setData({ ...this.cupPosition(covered ? 0 : this.travel), lifting: false,
      ...present(this.current, this.data.prefs.count) });
    if (changed) feedback();
  },
  cancelLift() {
    this.liftStart = null;
    const rested = this.current?.cup && !this.current.covered ? this.travel : 0;
    this.setData({ lifting: false, ...this.cupPosition(rested) });
  },
  cupPosition(position: number) {
    const lift = Math.max(0, Math.min(this.travel, position));
    // The stationary rack and the cup share a baseline.
    const reveal = this.travel > 0 ? Math.min(100, lift / (this.travel * rackHeight / openTravel) * 100) : 0;
    return { lift, reveal };
  }
});
