import type { Point } from "@/shared/types";

export const intersects = (a1: Point, a2: Point, b1: Point, b2: Point) => {
  // Proper segment intersection test (excluding shared endpoints)
  function orient(p: Point, q: Point, r: Point) {
    return (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
  }
  function onSeg(p: Point, q: Point, r: Point) {
    return (
      Math.min(p.x, r.x) <= q.x &&
      q.x <= Math.max(p.x, r.x) &&
      Math.min(p.y, r.y) <= q.y &&
      q.y <= Math.max(p.y, r.y)
    );
  }
  const o1 = orient(a1, a2, b1);
  const o2 = orient(a1, a2, b2);
  const o3 = orient(b1, b2, a1);
  const o4 = orient(b1, b2, a2);

  if (o1 === 0 && onSeg(a1, b1, a2)) return true;
  if (o2 === 0 && onSeg(a1, b2, a2)) return true;
  if (o3 === 0 && onSeg(b1, a1, b2)) return true;
  if (o4 === 0 && onSeg(b1, a2, b2)) return true;

  return o1 > 0 !== o2 > 0 && o3 > 0 !== o4 > 0;
};
