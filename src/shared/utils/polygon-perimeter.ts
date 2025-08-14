import type { Point } from "@/shared/types";
import { dist } from "@/shared/utils";

export const polygonPerimeter = (pts: Point[], closed: boolean): number => {
  if (pts.length < 2) return 0;
  let p = 0;
  for (let i = 0; i < pts.length - 1; i++) p += dist(pts[i], pts[i + 1]);
  if (closed) p += dist(pts[pts.length - 1], pts[0]);
  return p;
};
