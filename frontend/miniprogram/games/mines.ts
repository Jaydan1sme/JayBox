import { RandomSource, shuffle } from "./random";

export interface BoardConfig { rows: number; cols: number; mines: number }
export interface Cell { mine: boolean; open: boolean; flagged: boolean; adjacent: number }
export interface MineGame {
  config: BoardConfig;
  cells: Cell[];
  status: "ready" | "playing" | "won" | "lost";
  elapsed: number;
}

export const presets = [
  { label: "简单", rows: 9, cols: 9, mines: 10 },
  { label: "普通", rows: 16, cols: 16, mines: 40 },
  { label: "困难", rows: 16, cols: 30, mines: 99 }
] as const;

export function validConfig(value: unknown): value is BoardConfig {
  if (!value || typeof value !== "object") return false;
  const { rows, cols, mines } = value as BoardConfig;
  return [rows, cols, mines].every(Number.isInteger) &&
    rows >= 5 && rows <= 24 && cols >= 5 && cols <= 30 && mines > 0 && mines < rows * cols;
}

export function neighbors({ rows, cols }: BoardConfig, index: number): number[] {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const adjacent: number[] = [];
  for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y++) {
    for (let x = Math.max(0, col - 1); x <= Math.min(cols - 1, col + 1); x++) {
      if (y !== row || x !== col) adjacent.push(y * cols + x);
    }
  }
  return adjacent;
}

export function newGame(config: BoardConfig): MineGame {
  if (!validConfig(config)) throw new RangeError("Invalid board configuration");
  return {
    config: { rows: config.rows, cols: config.cols, mines: config.mines },
    cells: Array.from({ length: config.rows * config.cols }, () => ({
      mine: false, open: false, flagged: false, adjacent: 0
    })),
    status: "ready", elapsed: 0
  };
}

function placeMines(game: MineGame, first: number, random: RandomSource) {
  const safe = new Set([first, ...neighbors(game.config, first)]);
  const indexes = game.cells.map((_, index) => index);
  const pool = indexes.filter(index => game.config.mines <= indexes.length - safe.size
    ? !safe.has(index) : index !== first);
  shuffle(pool, random).slice(0, game.config.mines).forEach(index => {
    game.cells[index].mine = true;
  });
  game.cells.forEach((cell, index) => {
    cell.adjacent = neighbors(game.config, index).filter(i => game.cells[i].mine).length;
  });
  game.status = "playing";
}

function openCells(game: MineGame, indexes: number[]): boolean {
  const queue = [...indexes];
  const visited = new Set(queue);
  let changed = false;
  for (let offset = 0; offset < queue.length; offset++) {
    const index = queue[offset];
    const cell = game.cells[index];
    if (cell.flagged || cell.open) continue;
    cell.open = true;
    changed = true;
    if (cell.mine) {
      game.status = "lost";
      return true;
    }
    if (cell.adjacent === 0) {
      neighbors(game.config, index).forEach(next => {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      });
    }
  }
  if (changed && game.cells.every(cell => cell.mine || cell.open)) game.status = "won";
  return changed;
}

export function reveal(game: MineGame, index: number, random: RandomSource = Math.random): boolean {
  const cell = game.cells[index];
  if (!cell || cell.open || cell.flagged || game.status === "won" || game.status === "lost") return false;
  if (game.status === "ready") placeMines(game, index, random);
  return openCells(game, [index]);
}

export function flag(game: MineGame, index: number): boolean {
  const cell = game.cells[index];
  if (!cell || cell.open || game.status === "won" || game.status === "lost") return false;
  cell.flagged = !cell.flagged;
  return true;
}

export function chord(game: MineGame, index: number): boolean {
  const cell = game.cells[index];
  if (game.status !== "playing" || !cell?.open || cell.adjacent === 0) return false;
  const nearby = neighbors(game.config, index);
  if (nearby.filter(i => game.cells[i].flagged).length !== cell.adjacent) return false;
  return openCells(game, nearby);
}

export function restoreGame(raw: unknown): MineGame | null {
  if (!raw || typeof raw !== "object") return null;
  const game = raw as MineGame;
  if (!validConfig(game.config) || !Number.isFinite(game.elapsed) || game.elapsed < 0 ||
    !["ready", "playing", "won", "lost"].includes(game.status) ||
    !Array.isArray(game.cells) || game.cells.length !== game.config.rows * game.config.cols) return null;
  const cells = game.cells;
  if (cells.some(cell => !cell || typeof cell.mine !== "boolean" || typeof cell.open !== "boolean" ||
    typeof cell.flagged !== "boolean" || (cell.open && cell.flagged) ||
    !Number.isInteger(cell.adjacent) || cell.adjacent < 0 || cell.adjacent > 8)) return null;
  const mined = cells.filter(cell => cell.mine);
  if (game.status === "ready") return cells.every(cell => !cell.mine && !cell.open && cell.adjacent === 0) ? game : null;
  if (mined.length !== game.config.mines || cells.some((cell, index) =>
    cell.adjacent !== neighbors(game.config, index).filter(i => cells[i].mine).length)) return null;
  const pending = cells.some(cell => !cell.mine && !cell.open);
  const exploded = mined.some(cell => cell.open);
  const status = exploded ? "lost" : pending ? "playing" : "won";
  return status === game.status ? game : null;
}
