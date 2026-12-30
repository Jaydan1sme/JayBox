import { preferences, write, feedback, ThemeMode } from "../../services/local";
import { refreshCurrentTheme, themeBehavior } from "../../services/theme";

const games = [
  { path: "minesweeper", name: "扫雷", en: "Minesweeper", category: "经典益智", art: "grid" },
  { path: "dice", name: "摇骰子", en: "Dice", category: "聚会娱乐", art: "cube" },
  { path: "party-cards", name: "小姐牌", en: "Party Cards", category: "聚会娱乐", art: "cards" }
];

Page({
  behaviors: [themeBehavior],
  data: { games, settings: false, prefs: preferences(), modes: ["跟随系统", "浅色", "深色"], modeIndex: 0 },
  onShow() { this.loadPrefs(); },
  loadPrefs() {
    const prefs = preferences();
    this.setData({ prefs, modeIndex: ["system","light","dark"].indexOf(prefs.mode) });
  },
  play(event: WechatMiniprogram.TouchEvent) {
    const game = games[Number(event.currentTarget.dataset.index)];
    if (game) { feedback(); wx.navigateTo({url: "/pages/" + game.path + "/index"}); }
  },
  showSettings() { this.setData({settings:true}); },
  hideSettings() { this.setData({settings:false}); },
  noop() {},
  setMode(event: WechatMiniprogram.PickerChange) {
    const modes: ThemeMode[] = ["system", "light", "dark"];
    write("preferences", { ...preferences(), mode: modes[Number(event.detail.value)] });
    this.loadPrefs(); refreshCurrentTheme();
  },
  toggle(event: WechatMiniprogram.SwitchChange) {
    const key = event.currentTarget.dataset.key;
    if (key !== "sound" && key !== "haptic") return;
    write("preferences", { ...preferences(), [key]: event.detail.value });
    this.loadPrefs();
    if (event.detail.value) feedback();
  },
  onShareAppMessage() { return {title: "JayBox · 私人游戏盒子", path: "/pages/home/index"}; }
});
