import { BoardConfig, MineGame, chord, flag, newGame, presets, restoreGame, reveal, validConfig } from "../../games/mines";
import { feedback, read, write } from "../../services/local";
import { themeBehavior } from "../../services/theme";

const sessionKey = "mines.session";
const choices = [...presets.map(preset => preset.label), "自定义"];
const cellSize = 68;

function bestKey(config: BoardConfig) {
  return `mines.best.${config.rows}x${config.cols}.${config.mines}`;
}

function getBest(config: BoardConfig) {
  const value = read(bestKey(config));
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function presetIndex(config: BoardConfig) {
  const index = presets.findIndex(preset => preset.rows === config.rows && preset.cols === config.cols && preset.mines === config.mines);
  return index < 0 ? presets.length : index;
}

function clockText(elapsed: number) {
  const seconds = Math.floor(elapsed / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

interface Tile {
  id: number;
  state: string;
  number: number;
  label: string;
}

function tilesFor(game: MineGame): Tile[] {
  return game.cells.map((cell, id) => {
    let state = "closed";
    let label = "未翻开";
    if (game.status === "lost" && cell.open && cell.mine) { state = "exploded"; label = "触雷"; }
    else if (game.status === "lost" && cell.flagged && !cell.mine) { state = "wrong"; label = "标记错误"; }
    else if (cell.flagged || (game.status === "won" && cell.mine)) { state = "flag"; label = "已插旗"; }
    else if (game.status === "lost" && cell.mine) { state = "mine"; label = "地雷"; }
    else if (cell.open) { state = "open"; label = cell.adjacent ? `周围有${cell.adjacent}颗雷` : "空地"; }
    return { id, state, number: cell.open && !cell.mine ? cell.adjacent : 0, label };
  });
}

Page({
  behaviors: [themeBehavior],
  data: {
    choices, choice: 0, difficulty: "", specs: "", formRows: "", formCols: "", formMines: "", formError: "",
    setup: false, paused: false, flagMode: false, clock: "00:00", best: "—", remaining: 10,
    tiles: [] as Tile[], cols: 9, boardWidth: 0, boardHeight: 0,
    status: "ready" as MineGame["status"], newRecord: false
  },
  game: null as MineGame | null,
  startedAt: null as number | null,
  timer: null as number | null,
  visible: false,
  resumeOnDismiss: false,
  held: false,

  onLoad() {
    const saved = restoreGame(read(sessionKey));
    this.loadBoard(saved || newGame(presets[0]));
  },
  onShow() { this.visible = true; },
  onHide() { this.leave(); },
  onUnload() { this.leave(); },
  leave() {
    this.visible = false;
    this.resumeOnDismiss = false;
    this.pause();
  },
  loadBoard(game: MineGame) {
    this.stopClock();
    this.game = game;
    const { rows, cols, mines } = game.config;
    const best = getBest(game.config);
    this.setData({
      difficulty: choices[presetIndex(game.config)], specs: `${rows} × ${cols} · ${mines} 雷`,
      cols, boardWidth: cols * cellSize, boardHeight: rows * cellSize,
      best: best === null ? "—" : clockText(best), paused: game.status === "playing",
      flagMode: false, newRecord: false, setup: false
    });
    this.renderBoard();
  },
  elapsed() {
    return (this.game?.elapsed || 0) + (this.startedAt === null ? 0 : Math.max(0, Date.now() - this.startedAt));
  },
  startClock() {
    if (this.startedAt !== null || this.game?.status !== "playing" || !this.visible) return;
    this.startedAt = Date.now();
    this.timer = setInterval(() => {
      const clock = clockText(this.elapsed());
      if (clock !== this.data.clock) this.setData({ clock });
    }, 250);
  },
  stopClock() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    if (this.startedAt !== null && this.game) this.game.elapsed = this.elapsed();
    this.startedAt = null;
  },
  persist() {
    if (this.game) write(sessionKey, { ...this.game, elapsed: this.elapsed() });
  },
  pause() {
    if (this.game?.status !== "playing") return;
    this.stopClock();
    this.setData({ paused: true, clock: clockText(this.elapsed()) });
    this.persist();
  },
  resume() {
    if (!this.visible || this.data.setup || this.game?.status !== "playing") return;
    this.setData({ paused: false });
    this.startClock();
  },
  renderBoard() {
    if (!this.game) return;
    const { status, config, cells } = this.game;
    this.setData({
      tiles: tilesFor(this.game), status, clock: clockText(this.elapsed()),
      remaining: status === "won" ? 0 : config.mines - cells.filter(cell => cell.flagged).length
    });
  },
  setMode(event: WechatMiniprogram.TouchEvent) {
    this.setData({ flagMode: event.currentTarget.dataset.mode === "flag" });
  },
  touchStart() { this.held = false; },
  holdTile(event: WechatMiniprogram.TouchEvent) {
    this.held = true;
    this.act(Number(event.currentTarget.dataset.id), true);
  },
  tapTile(event: WechatMiniprogram.TouchEvent) {
    if (!this.held) this.act(Number(event.currentTarget.dataset.id), false);
    this.held = false;
  },
  act(id: number, longPress: boolean) {
    const game = this.game;
    if (!this.visible || !game || this.data.paused || this.data.setup || !game.cells[id]) return;
    const cell = game.cells[id];
    let changed: boolean;
    if (!longPress && cell.open) changed = chord(game, id);
    else if (longPress || this.data.flagMode) changed = flag(game, id);
    else changed = reveal(game, id);
    if (!changed) return;
    if (game.status === "playing") this.startClock();
    if (game.status === "won" || game.status === "lost") {
      this.stopClock();
      if (game.status === "won") {
        const best = getBest(game.config);
        if (best === null || game.elapsed < best) {
          write(bestKey(game.config), game.elapsed);
          this.setData({ best: clockText(game.elapsed), newRecord: true });
        }
      }
    }
    this.renderBoard();
    this.persist();
    feedback();
  },
  openSetup() {
    if (!this.game) return;
    this.resumeOnDismiss = this.startedAt !== null;
    this.pause();
    const { rows, cols, mines } = this.game.config;
    this.setData({
      choice: presetIndex(this.game.config), formRows: String(rows), formCols: String(cols),
      formMines: String(mines), formError: "", setup: true
    });
  },
  closeSetup() {
    this.setData({ setup: false });
    if (this.resumeOnDismiss) this.resume();
    this.resumeOnDismiss = false;
  },
  chooseDifficulty(event: WechatMiniprogram.TouchEvent) {
    this.setData({ choice: Number(event.currentTarget.dataset.index), formError: "" });
  },
  inputCustom(event: WechatMiniprogram.Input) {
    const key = event.currentTarget.dataset.field;
    if (key === "formRows" || key === "formCols" || key === "formMines") {
      this.setData({ [key]: event.detail.value, formError: "" });
    }
  },
  startBoard() {
    const { choice, formRows, formCols, formMines } = this.data;
    const config = presets[choice] || { rows: Number(formRows), cols: Number(formCols), mines: Number(formMines) };
    if (!validConfig(config)) {
      this.setData({ formError: "行数需为 5–24，列数需为 5–30。雷数至少为 1，且须少于格子总数。" });
      return;
    }
    this.resumeOnDismiss = false;
    this.loadBoard(newGame(config));
    this.persist();
    feedback();
  },
  noop() {}
});
