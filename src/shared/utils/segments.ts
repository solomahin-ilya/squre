import type { Point } from "@/shared/types";

export const segments = (Points: Point[], closed: boolean) => {
  const segs: { a: Point; b: Point }[] = [];
  for (let i = 0; i < Points.length - 1; i++)
    segs.push({ a: Points[i], b: Points[i + 1] });
  if (closed && Points.length > 2)
    segs.push({ a: Points[Points.length - 1], b: Points[0] });
  return segs;
};
