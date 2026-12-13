import { randomInt } from "node:crypto";
export function draw(count: number) {
  const deck = Array.from({ length: 78 }, (_, i) => i);
  return Array.from({ length: count }, () => ({
    id: deck.splice(randomInt(deck.length), 1)[0],
    rev: !!randomInt(2),
  }));
}
export const cast = () => 6 + randomInt(2) + randomInt(2) + randomInt(2);
