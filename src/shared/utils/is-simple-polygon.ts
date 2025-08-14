import { intersects, segments } from "@/shared/utils";
import type { Point } from "@/shared/types";

export const isSimplePolygon = (pts: Point[], closed: boolean) => {
  const segs = segments(pts, closed);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      // Skip adjacent segments and the first-last pair when open
      const sharesEndpoint =
        segs[i].a === segs[j].a ||
        segs[i].a === segs[j].b ||
        segs[i].b === segs[j].a ||
        segs[i].b === segs[j].b;
      if (sharesEndpoint) continue;
      if (intersects(segs[i].a, segs[i].b, segs[j].a, segs[j].b)) return false;
    }
  }
  return true;
};
