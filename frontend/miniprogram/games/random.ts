export type RandomSource = () => number;

export function shuffle<T>(items: T[], random: RandomSource = Math.random): T[] {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}
