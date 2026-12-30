import { RandomSource, shuffle } from "./random";

export const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export type Rank = typeof ranks[number];
export interface Rule { title: string; description: string }
export type RuleBook = Record<Rank, Rule>;
export const defaultRules: RuleBook = {
  "A": { title: "遮眼指人", description: "遮住一位玩家的眼睛，悄悄指向另一位玩家，问被遮眼的人「喝不喝？」答不喝，被指到的人就不用喝。答喝，被指到的人喝，喝多少、怎么喝由被遮眼的人决定。" },
  "2": { title: "小姐牌", description: "抽到这张牌的人当小姐。任意一位玩家喝酒时，都可以叫小姐陪喝，直到下一位抽到 2 的人接任。" },
  "3": { title: "逛三园", description: "选动物园、植物园或水果园。大家顺序说出该园里的一样东西，说不出或说重复的人喝。" },
  "4": { title: "免死金牌", description: "可以留着用。轮到自己喝酒时，打出这张牌可抵挡一次，用完失效。" },
  "5": { title: "照相机", description: "可以随时打出。喊「咔嚓」后其他人定格，最先动的人喝。用完失效。" },
  "6": { title: "摸鼻子", description: "可以随时用。持牌人悄悄摸鼻子，其他人跟着摸，最后一个摸的人喝。用完失效。" },
  "7": { title: "逢七拍手", description: "从 1 开始按顺序报数。遇到含 7 的数或 7 的倍数，拍手代替报数。拍手后改为反方向，接着往下数。" },
  "8": { title: "厕所牌", description: "可以留着用。这一局想去厕所时可以打出这张牌，用完失效。" },
  "9": { title: "自罚", description: "抽到这张牌的人自己喝。" },
  "10": { title: "神经病", description: "抽到这张牌的人可以主动搭话，谁回应他，谁就喝。" },
  "J": { title: "左边喝", description: "抽到这张牌的人左手边的玩家喝。" },
  "Q": { title: "右边喝", description: "抽到这张牌的人右手边的玩家喝。" },
  "K": { title: "传令牌", description: "第一个抽到 K 的人先喝，再定下一个抽到 K 的人怎么喝、喝多少。之后每位抽到 K 的人先按上一位定的方式喝，再给下一位定规则。" },
};

// Older clients saved every rank, including defaults, alongside user edits.
const legacyDefaults: RuleBook = {
  A: { title: "小小邀请", description: "邀请一位朋友分享一件最近让自己开心的事。也可以换你先讲。" },
  "2": { title: "搭档牌", description: "邀请一位愿意参加的朋友成为搭档。下一次任务可以由你们一起完成。" },
  "3": { title: "逛三园", description: "选择水果、动物或城市。大家轮流说一种，尽量避免重复。" },
  "4": { title: "摸鼻子", description: "悄悄摸一下鼻子，看到的朋友可以跟做。最后一位可以为下一轮选主题。" },
  "5": { title: "照相机", description: "说出「咔嚓」，愿意参加的人就地定格五秒。" },
  "6": { title: "柳树接龙", description: "从「一棵柳树扭一扭」开始，下家接「两棵柳树扭两扭」。可以只说不做动作。" },
  "7": { title: "逢七过", description: "轮流报数。遇到包含七或是七的倍数时，用拍手代替报数。" },
  "8": { title: "轮空牌", description: "可以留到想休息时用，跳过一个任务。任何时候也都可以直接跳过。" },
  "9": { title: "猜一猜", description: "想一个简单谜语，请大家一起猜。也可以分享谜底背后的趣事。" },
  "10": { title: "无声表达", description: "用一个简单手势表示一种动物、天气或运动，请大家猜。" },
  J: { title: "左边请", description: "邀请左边的朋友推荐一种食物或一首歌。" },
  Q: { title: "右边请", description: "邀请右边的朋友分享今天的一件小趣事。" },
  K: { title: "临时约定", description: "提议一条全桌同意的轻松约定，比如下一轮改用左手传手机。任何人可以选择轮空。" }
};
const suits = [
  { mark: "♠", name: "黑桃", red: false },
  { mark: "♥", name: "红心", red: true },
  { mark: "♣", name: "梅花", red: false },
  { mark: "♦", name: "方块", red: true }
];

type RetainedStatus = "pending" | "used";
export interface CardSession {
  deck: number[];
  cursor: number;
  skipped: number[];
  retained: Partial<Record<number, RetainedStatus>>;
}

export function validRule(value: unknown): value is Rule {
  if (!value || typeof value !== "object") return false;
  const { title, description } = value as Rule;
  return typeof title === "string" && title.trim().length > 0 && title.length <= 16 &&
    typeof description === "string" && description.trim().length > 0 && description.length <= 160;
}

export function ruleOverrides(value: unknown, legacy = false): Partial<RuleBook> {
  const overrides: Partial<RuleBook> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return overrides;
  const saved = value as Partial<RuleBook>;
  for (const rank of ranks) {
    const rule = saved[rank];
    if (!validRule(rule)) continue;
    const original = legacyDefaults[rank];
    if (!legacy || rule.title !== original.title || rule.description !== original.description) {
      overrides[rank] = rule;
    }
  }
  return overrides;
}

export function newSession(random: RandomSource = Math.random): CardSession {
  return { deck: shuffle(Array.from({ length: 52 }, (_, id) => id), random), cursor: 0, skipped: [], retained: {} };
}

export function draw(session: CardSession): number | null {
  if (session.cursor >= session.deck.length) return null;
  return session.deck[session.cursor++];
}

export function skipTask(session: CardSession): boolean {
  const current = session.deck[session.cursor - 1];
  if (current === undefined || session.skipped.includes(current)) return false;
  session.skipped.push(current);
  return true;
}

export function retainCurrent(session: CardSession): boolean {
  const id = session.deck[session.cursor - 1];
  if (id === undefined || session.retained[id]) return false;
  session.retained[id] = "pending";
  return true;
}

export function markRetainedUsed(session: CardSession, id: number): boolean {
  if (session.retained[id] !== "pending") return false;
  session.retained[id] = "used";
  return true;
}

export function decodeCard(id: number) {
  return { id, rank: ranks[id % ranks.length], ...suits[Math.floor(id / ranks.length)] };
}

export function restoreSession(value: unknown): CardSession | null {
  if (!value || typeof value !== "object") return null;
  const session = value as CardSession;
  const { deck, cursor, skipped } = session;
  if (!Array.isArray(deck) || deck.length !== 52 || new Set(deck).size !== 52 ||
    deck.some(id => !Number.isInteger(id) || id < 0 || id >= 52) ||
    !Number.isInteger(cursor) || cursor < 0 || cursor > 52 ||
    !Array.isArray(skipped) || skipped.some(id => !deck.slice(0, cursor).includes(id)) ||
    new Set(skipped).size !== skipped.length) return null;
  const retained = session.retained === undefined ? {} : session.retained;
  if (!retained || typeof retained !== "object" || Array.isArray(retained)) return null;
  const drawnIds = new Set(deck.slice(0, cursor).map(String));
  if (Object.entries(retained).some(([id, status]) =>
    !drawnIds.has(id) || (status !== "pending" && status !== "used"))) return null;
  return { deck, cursor, skipped, retained };
}
