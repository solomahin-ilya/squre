import type { Point } from "@/shared/types";

export const dist = (a: Point, b: Point) => {
  const dx = a.x - b.x,
    dy = a.y - b.y;
  return Math.hypot(dx, dy);
};
