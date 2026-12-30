Component({
  properties: { title: String, back: Boolean },
  data: { top: 24, height: 44, right: 100 },
  lifetimes: {
    attached() {
      const capsule = wx.getMenuButtonBoundingClientRect();
      const window = wx.getWindowInfo();
      const top = window.statusBarHeight || 24;
      if (capsule.width > 0) this.setData({
        top, height: Math.max(44, (capsule.top - top) * 2 + capsule.height),
        right: window.windowWidth - capsule.left + 8
      });
    }
  },
  methods: {
    goBack() {
      if (getCurrentPages().length > 1) wx.navigateBack();
      else wx.reLaunch({ url: "/pages/home/index" });
    }
  }
});
