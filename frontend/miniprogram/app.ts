import { refreshCurrentTheme } from "./services/theme";

App({
  onLaunch() {
    wx.onThemeChange(event => refreshCurrentTheme(event.theme));
    wx.onAppRouteDone(() => refreshCurrentTheme());
  },
  onShow() { refreshCurrentTheme(); }
});
