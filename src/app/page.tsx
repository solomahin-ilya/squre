"use client";

import Image from "next/image";
import {
  MouseEvent,
  MouseEventHandler,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { Button, Input } from "@/shared/components";
import {
  dist,
  isSimplePolygon,
  polygonArea,
  polygonPerimeter,
  segments,
  snapToGrid,
} from "@/shared/utils";
import { useResize } from "@/shared/hooks";
import type { Point } from "@/shared/types";
import ArrowIcon from "public/arrow.svg";

export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [closed, setClosed] = useState(false);
  const [hover, setHover] = useState<Point | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [snap, setSnap] = useState(true);
  const [pxPerMeter, setPxPerMeter] = useState(50); // 50 px == 1 m by default
  const [message, setMessage] = useState<string | null>(null);
  const [showPanel, setShowPanel] = useState(false);

  // Derived values
  const areaM2 = useMemo(() => {
    if (!closed || points.length < 3) return 0;
    const px2 = polygonArea(points);
    return px2 / (pxPerMeter * pxPerMeter);
  }, [points, closed, pxPerMeter]);

  const perimeterM = useMemo(() => {
    const p = polygonPerimeter(points, closed);
    return p / pxPerMeter;
  }, [points, closed, pxPerMeter]);

  const gridStep = useMemo(() => pxPerMeter, [pxPerMeter]);

  const getPoint = (event: MouseEvent): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const point: Point = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    return snap && gridStep > 0 ? snapToGrid(point, gridStep) : point;
  };

  const handleClick: MouseEventHandler = (event) => {
    const point = getPoint(event);

    setMessage(null);
    setPoints((prev) => {
      if (closed) return prev; // ignore when closed; use buttons to edit
      if (prev.length === 0) return [point];
      // If near the start point and we already have 2+, close polygon
      const nearStart =
        prev.length >= 2 &&
        dist(point, prev[0]) <= Math.max(10, gridStep * 0.2);
      if (nearStart) {
        setClosed(true);
        return prev;
      }
      return [...prev, point];
    });
  };

  const handleMove: MouseEventHandler = (event) => {
    const point = getPoint(event);
    setHover(point);
  };

  const handleDoubleClick = () => {
    if (!closed && points.length >= 3) setClosed(true);
  };

  const undo = () => {
    setMessage(null);
    if (closed) {
      setClosed(false);
      return;
    }
    setPoints((prev) => prev.slice(0, -1));
  };

  const clearAll = () => {
    setPoints([]);
    setClosed(false);
    setMessage(null);
  };

  const closePoly = () => {
    if (points.length < 3) {
      setMessage("Добавьте минимум 3 точки, чтобы замкнуть контур.");
      return;
    }
    setClosed(true);
  };

  const draw = () => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Grid
    if (showGrid && gridStep > 0) {
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(0,0,0,0.08)";
      for (let x = 0; x <= w; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Bold each 1m line already
      ctx.restore();
    }

    // Draw polygon fill if closed
    if (closed && points.length >= 3) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++)
        ctx.lineTo(points[i].x, points[i].y);
      ctx.closePath();
      ctx.fillStyle = "rgba(16, 185, 129, 0.12)";
      ctx.fill();
      ctx.restore();
    }

    // Draw segments if status is equal the preview
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#111827";
    ctx.beginPath();
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i],
        b = points[i + 1];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    if (closed && points.length >= 3) {
      const a = points[points.length - 1],
        b = points[0];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    } else if (hover && points.length > 0) {
      // Preview to hover
      ctx.moveTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.lineTo(hover.x, hover.y);
    }
    ctx.stroke();
    ctx.restore();

    // Preview line to cursor (gray)
    if (!closed && hover && points.length > 0) {
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#b6b6b6"; // серый цвет
      ctx.beginPath();
      ctx.moveTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.lineTo(hover.x, hover.y);
      ctx.stroke();
      ctx.restore();
    }

    // Draw points
    ctx.save();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? "#10b981" : "#111827";
      ctx.fill();
    }
    ctx.restore();

    // Segment labels (lengths)
    ctx.save();
    ctx.font = "12px ui-sans-serif, system-ui, -apple-system, Segoe UI";
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    const segs = segments(points, closed || (!!hover && points.length > 0));
    for (let i = 0; i < segs.length; i++) {
      const { a, b } = segs[i];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const lenM = dist(a, b) / pxPerMeter;
      const label = `${lenM.toFixed(2)} м`;
      ctx.fillText(label, mid.x + 6, mid.y - 6);
    }
    ctx.restore();

    // Hover crosshair
    if (hover) {
      ctx.save();
      ctx.strokeStyle = "rgba(51,51,51,0.2)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hover.x, 0);
      ctx.lineTo(hover.x, h);
      ctx.moveTo(0, hover.y);
      ctx.lineTo(w, hover.y);
      ctx.stroke();
      ctx.restore();
    }
  };

  useResize(canvasRef, draw);

  // Redraw on state changes
  useEffect(() => {
    draw();
  }, [points, hover, closed, showGrid, snap, pxPerMeter]);

  // Validate polygon simplicity
  const simple = useMemo(
    () => isSimplePolygon(points, closed),
    [points, closed],
  );

  const onToggleShowPanel = useCallback(() => {
    setShowPanel((value) => !value);
  }, [setShowPanel]);

  const onRightCanvasClickHandler: MouseEventHandler = useCallback(
    (event) => {
      event.preventDefault();
    },
    [setHover],
  );

  const onMouseLeave: MouseEventHandler = useCallback(() => {
    setHover(null);
  }, [setHover]);

  return (
    <main
      ref={containerRef}
      className="min-h-screen w-full bg-neutral-50 text-neutral-900"
    >
      <div className="mx-auto gap-4">
        <section className="w-full">
          <div className="relative h-svh bg-white overflow-hidden">
            <div className="absolute left-3 top-3 z-10 rounded-xl bg-white/90 backdrop-blur px-3 py-2 shadow border border-neutral-200 flex items-center gap-3">
              <span className="text-sm font-medium">Масштаб:</span>
              <input
                className="w-28 rounded-lg border border-neutral-300 px-2 py-1 text-sm"
                type="number"
                min={5}
                step={1}
                value={pxPerMeter}
                onChange={(e) =>
                  setPxPerMeter(Math.max(5, Number(e.target.value) || 1))
                }
                title="Пикселей на метр"
              />
              <span className="text-xs text-neutral-500">px/м</span>
              <Input
                type="checkbox"
                label="Сетка"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
              />
              <Input
                type="checkbox"
                checked={snap}
                label="Привязка"
                onChange={(e) => setSnap(e.target.checked)}
              />
            </div>

            <canvas
              ref={canvasRef}
              onClick={handleClick}
              onDoubleClick={handleDoubleClick}
              onMouseMove={handleMove}
              onMouseLeave={onMouseLeave}
              onContextMenu={onRightCanvasClickHandler}
              className="block h-full w-full cursor-crosshair"
            />

            <div className="absolute bottom-3 left-3 z-10 flex flex-wrap gap-2">
              <Button onClick={undo}>Отменить</Button>
              <Button
                onClick={closePoly}
                className="bg-emerald-600! hover:bg-emerald-700! text-white"
              >
                Замкнуть контур
              </Button>
              <Button onClick={clearAll}>Очистить</Button>
            </div>
          </div>
        </section>
        <section
          className={clsx(
            "transition absolute translate-x-full right-3 bottom-3 max-w-[512px]",
            {
              ["translate-x-0!"]: showPanel,
            },
          )}
        >
          <div className="relative rounded-2xl bg-white border border-neutral-200 shadow-sm p-4 flex flex-col gap-4">
            <Image
              className={clsx(
                "transition absolute top-0 left-[-32px] w-8 h-8",
                { ["rotate-180"]: showPanel },
              )}
              src={ArrowIcon}
              alt="arrow-icon"
              onClick={onToggleShowPanel}
            />
            <h2 className="text-lg font-semibold">Параметры помещения</h2>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-neutral-200 p-3">
                <p className="text-neutral-500">Периметр</p>
                <span className="text-xl font-semibold">
                  {perimeterM.toFixed(2)} м
                </span>
              </div>
              <div className="rounded-xl border border-neutral-200 p-3">
                <p className="text-neutral-500">Площадь</p>
                <span className="text-xl font-semibold">
                  {areaM2.toFixed(2)} м²
                </span>
              </div>
            </div>

            {!simple && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 p-3 text-sm">
                Контур самопересекается. Исправьте форму, иначе площадь может
                быть некорректной.
              </div>
            )}

            {message && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 text-blue-900 p-3 text-sm">
                {message}
              </div>
            )}

            <div className="text-sm text-neutral-600 leading-relaxed">
              <p className="mb-2">
                Кликните на холст, чтобы поставить точки стен (вершины). Двойной
                клик или кнопка «Замкнуть контур» — завершение фигуры. Включите
                «Сетку» и «Привязку» для более точной разметки.
              </p>
              <p>
                Масштаб определяет соответствие пикселей метрам: при значении{" "}
                <span className="font-medium">{pxPerMeter}</span> одна клетка
                сетки равна 1 м.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-medium mb-2">
                Сегменты (длины стен)
              </h3>
              <div className="h-48 overflow-auto rounded-xl border border-neutral-200">
                <table className="w-full text-sm">
                  <thead className="bg-neutral-50">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium text-neutral-600">
                        #
                      </th>
                      <th className="text-left px-3 py-2 font-medium text-neutral-600">
                        От
                      </th>
                      <th className="text-left px-3 py-2 font-medium text-neutral-600">
                        До
                      </th>
                      <th className="text-left px-3 py-2 font-medium text-neutral-600">
                        Длина
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {segments(points, closed).map(({ a, b }, i) => (
                      <tr key={i} className="odd:bg-white even:bg-neutral-50">
                        <td className="px-3 py-2">{i + 1}</td>
                        <td className="px-3 py-2">
                          ({Math.round(a.x)}, {Math.round(a.y)})
                        </td>
                        <td className="px-3 py-2">
                          ({Math.round(b.x)}, {Math.round(b.y)})
                        </td>
                        <td className="px-3 py-2">
                          {(dist(a, b) / pxPerMeter).toFixed(2)} м
                        </td>
                      </tr>
                    ))}
                    {points.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-6 text-center text-neutral-500"
                        >
                          Нет данных — начните кликать по холсту
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <span className="text-xs text-neutral-500">
              Подсказка: наведите курсор на начальную точку, чтобы быстро
              замкнуть контур (она подсвечена зелёным).
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
