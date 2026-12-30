import type { RandomSource } from "./random";

export const pipLayouts: readonly number[][] = [
  [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]
];

export function validCount(count: unknown): count is number {
  return typeof count === "number" && Number.isInteger(count) && count >= 1 && count <= 6;
}

export function rollDice(count: number, random: RandomSource = Math.random): number[] {
  if (!validCount(count)) throw new RangeError("Dice count must be 1–6");
  return Array.from({ length: count }, () => Math.floor(random() * 6) + 1);
}

export interface DieOrientation {
  top: number;
  bottom: number;
  front: number;
  back: number;
  left: number;
  right: number;
}

function cubeOrientations(): DieOrientation[] {
  const reference = { top: 1, bottom: 6, front: 2, back: 5, left: 4, right: 3 };
  const queue = [reference];
  const seen = new Set<string>();
  const result: DieOrientation[] = [];
  for (let index = 0; index < queue.length; index++) {
    const pose = queue[index];
    const { top, bottom, front, back, left, right } = pose;
    const key = [top, bottom, front, back, left, right].join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(pose);
    // Proper quarter-turns around two perpendicular axes generate all 24 poses.
    queue.push({ top: front, bottom: back, front: bottom, back: top, left, right });
    queue.push({ top, bottom, front: left, back: right, left: back, right: front });
  }
  return result.sort((a, b) => a.top - b.top);
}

const orientations = cubeOrientations();

export interface DiceRoll {
  values: readonly number[];
  orientations: readonly DieOrientation[];
  cup: boolean;
  covered: boolean;
}

export function newRoll(count: number, cup: boolean, random: RandomSource = Math.random): DiceRoll {
  if (!validCount(count)) throw new RangeError("Dice count must be 1–6");
  const poses = Array.from({ length: count }, () => orientations[Math.floor(random() * orientations.length)]);
  return { values: poses.map(pose => pose.top), orientations: poses, cup, covered: cup };
}

export function toggleCup(roll: DiceRoll | null): DiceRoll | null {
  return roll?.cup ? { ...roll, covered: !roll.covered } : roll;
}

export class ShakeDetector {
  private baseline: number[] | null = null;
  private triggeredAt = -Infinity;

  sample(x: number, y: number, z: number, now: number): boolean {
    const baseline = this.baseline;
    this.baseline = [x, y, z];
    if (!baseline || now - this.triggeredAt < 950) return false;
    if (Math.hypot(x - baseline[0], y - baseline[1], z - baseline[2]) < 1.65) return false;
    this.triggeredAt = now;
    return true;
  }
}
