import { preferences } from "./local";

function apply(page: WechatMiniprogram.Page.Instance<{}, {}>, system?: string) {
  const mode = preferences().mode;
  const theme = mode === "system" ? (system || wx.getAppBaseInfo().theme || "light") : mode;
  page.setData({ theme });
  wx.setNavigationBarColor({
    frontColor: theme === "dark" ? "#ffffff" : "#000000",
    backgroundColor: theme === "dark" ? "#101012" : "#f5f5f7"
  });
}

export const themeBehavior = Behavior({
  data: { theme: "light" },
  methods: {
    refreshTheme() { apply(this as unknown as WechatMiniprogram.Page.Instance<{}, {}>); }
  }
});

export function refreshCurrentTheme(system?: string) {
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  if (page) apply(page, system);
}
