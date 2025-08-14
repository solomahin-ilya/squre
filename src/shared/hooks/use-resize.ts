// Resize and HiDPI handling
import { RefObject, useEffect } from "react";

export const useResize = (
  canvasRef: RefObject<HTMLCanvasElement> | null,
  onResize: () => void,
) => {
  useEffect(() => {
    const canvas = canvasRef?.current;
    const resize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      onResize();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [canvasRef, onResize]);
};
