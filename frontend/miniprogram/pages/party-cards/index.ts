import { CardSession, Rank, RuleBook, decodeCard, defaultRules, draw, markRetainedUsed, newSession, ranks, restoreSession, retainCurrent, ruleOverrides, skipTask, validRule } from "../../games/cards";
import { feedback, read, write } from "../../services/local";
import { themeBehavior } from "../../services/theme";

const sessionKey = "party-session";
const rulesKey = "party-rule-overrides";

function savedOverrides(): Partial<RuleBook> {
  const saved = read(rulesKey);
  if (saved !== "" && saved !== undefined && saved !== null) return ruleOverrides(saved);
  const legacy = read("party-rules");
  const overrides = ruleOverrides(legacy, true);
  if (legacy && typeof legacy === "object") write(rulesKey, overrides);
  return overrides;
}

function viewOf(session: CardSession, rules: RuleBook) {
  const history = session.deck.slice(0, session.cursor).map((id, i) => {
    const card = decodeCard(id);
    return {
      ...card, turn: i + 1, rule: rules[card.rank],
      skipped: session.skipped.includes(id), retainedStatus: session.retained[id] || ""
    };
  }).reverse();
  const retainedCards = history.filter(card => card.retainedStatus === "pending");
  return { history, retainedCards, current: history[0] || null, drawn: session.cursor, left: 52 - session.cursor };
}

Page({
  behaviors: [themeBehavior],
  data: {
    ...viewOf({ deck: [], cursor: 0, skipped: [], retained: {} }, defaultRules),
    ranks, rank: "A" as Rank, draftTitle: "", draftDescription: "", error: "",
    sheet: "" as "" | "history" | "rules" | "retained", dealing: false
  },
  session: null as CardSession | null,
  rules: defaultRules,
  overrides: {} as Partial<RuleBook>,
  timer: 0,
  onLoad() {
    this.overrides = savedOverrides();
    this.rules = { ...defaultRules, ...this.overrides };
    this.session = restoreSession(read(sessionKey)) || newSession();
    this.saveSession();
  },
  onHide() {
    clearTimeout(this.timer);
    this.setData({ dealing: false });
  },
  onUnload() {
    clearTimeout(this.timer);
  },
  saveSession() {
    if (!this.session) return;
    write(sessionKey, this.session);
    this.setData(viewOf(this.session, this.rules));
  },
  drawCard() {
    if (!this.session || this.data.dealing || draw(this.session) === null) return;
    this.saveSession();
    feedback();
    this.setData({ dealing: true });
    this.timer = setTimeout(() => this.setData({ dealing: false }), 300);
  },
  skip() {
    if (!this.session || this.data.dealing || !skipTask(this.session)) return;
    this.saveSession();
    feedback();
  },
  retain() {
    if (!this.session || this.data.dealing || !retainCurrent(this.session)) return;
    this.saveSession();
    feedback();
  },
  useRetained(event: WechatMiniprogram.TouchEvent) {
    const id = Number(event.currentTarget.dataset.id);
    if (!this.session || !markRetainedUsed(this.session, id)) return;
    this.saveSession();
    feedback();
  },
  newDeck() {
    if (this.data.dealing) return;
    wx.showModal({
      title: "重新洗牌？", content: "本局抽牌历史和留用牌会清空，保留自定义牌规。",
      confirmText: "洗牌", success: ({ confirm }) => {
        if (!confirm) return;
        this.session = newSession();
        this.saveSession();
        this.closeSheet();
        feedback();
      }
    });
  },
  openHistory() { this.setData({ sheet: "history" }); },
  openRetained() { this.setData({ sheet: "retained" }); },
  openRules() {
    this.editRank(this.data.current?.rank || "A");
    this.setData({ sheet: "rules" });
  },
  closeSheet() { this.setData({ sheet: "" }); },
  noop() {},
  editRank(rank: Rank) {
    const rule = this.rules[rank];
    this.setData({ rank, draftTitle: rule.title, draftDescription: rule.description, error: "" });
  },
  chooseRank(event: WechatMiniprogram.TouchEvent) {
    const rank = event.currentTarget.dataset.rank;
    if (ranks.includes(rank)) this.editRank(rank);
  },
  typeTitle(event: WechatMiniprogram.Input) { this.setData({ draftTitle: event.detail.value, error: "" }); },
  typeDescription(event: WechatMiniprogram.Input) { this.setData({ draftDescription: event.detail.value, error: "" }); },
  saveRule() {
    const { rank, draftTitle, draftDescription } = this.data;
    const rule = { title: draftTitle.trim(), description: draftDescription.trim() };
    if (!validRule(rule)) {
      this.setData({ error: "请填写任务名称（最多16字）和说明（最多160字）。" });
      return;
    }
    this.overrides = { ...this.overrides, [rank]: rule };
    this.rules = { ...defaultRules, ...this.overrides };
    write(rulesKey, this.overrides);
    this.editRank(rank);
    if (this.session) this.setData(viewOf(this.session, this.rules));
    wx.showToast({ title: "已保存 " + rank + " 的牌规", icon: "success" });
  },
  resetRules() {
    wx.showModal({
      title: "恢复默认牌规？", content: "全部 13 个点数都会恢复为默认任务。", confirmText: "恢复",
      success: ({ confirm }) => {
        if (!confirm) return;
        this.overrides = {};
        this.rules = { ...defaultRules };
        write(rulesKey, this.overrides);
        this.editRank(this.data.rank);
        if (this.session) this.setData(viewOf(this.session, this.rules));
        wx.showToast({ title: "已恢复默认牌规", icon: "success" });
      }
    });
  }
});
