import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AngleUnit,
  compileFunctionOfX,
  numericalDerivative,
  numericalIntegral,
} from '../utils/scientificEngine';

interface PlotCurve {
  id: string;
  expr: string;
  color: string;
  visible: boolean;
}

interface GraphingLabProps {
  angleUnit: AngleUnit;
  externalPlotFunctions: string[] | null;
  onConsumeExternalPlotFunctions: () => void;
}

const CURVE_COLORS = ['#38BDF8', '#F59E0B', '#10B981', '#A78BFA'];

const PRESETS: Array<{ label: string; exprs: string[] }> = [
  { label: 'Damped Wave', exprs: ['exp(-0.15*x) * cos(3*x)', 'exp(-0.15*x)'] },
  { label: 'Cubic & Tangent', exprs: ['0.25*x^3 - 2*x', '0.75*x^2 - 2'] },
  { label: 'Sigmoid', exprs: ['1 / (1 + exp(-x))', '0.5'] },
  { label: 'Sinc Pulse', exprs: ['sin(3*x) / x'] },
];

export function GraphingLab({
  angleUnit,
  externalPlotFunctions,
  onConsumeExternalPlotFunctions,
}: GraphingLabProps) {
  const [curves, setCurves] = useState<PlotCurve[]>([
    { id: 'c1', expr: 'sin(x) + 0.3*cos(3*x)', color: CURVE_COLORS[0], visible: true },
    { id: 'c2', expr: '0.15*x^2 - 1.5', color: CURVE_COLORS[1], visible: true },
  ]);
  const [viewport, setViewport] = useState({
    xMin: -10,
    xMax: 10,
    yMin: -6,
    yMax: 6,
  });
  const [showDerivative, setShowDerivative] = useState(false);
  const [showIntegral, setShowIntegral] = useState(false);
  const [integralBounds, setIntegralBounds] = useState<{ a: number; b: number }>({ a: -2, b: 2 });
  const [probeX, setProbeX] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number; vp: typeof viewport } | null>(null);

  useEffect(() => {
    if (externalPlotFunctions && externalPlotFunctions.length > 0) {
      setCurves(
        externalPlotFunctions.slice(0, 4).map((expr, idx) => ({
          id: `ext-${idx}-${Date.now()}`,
          expr,
          color: CURVE_COLORS[idx % CURVE_COLORS.length],
          visible: true,
        }))
      );
      onConsumeExternalPlotFunctions();
    }
  }, [externalPlotFunctions, onConsumeExternalPlotFunctions]);

  const compiledCurves = useMemo(() => {
    return curves.map((curve) => {
      if (!curve.expr.trim()) return { ...curve, fn: null, error: 'Empty' };
      try {
        const fn = compileFunctionOfX(curve.expr, angleUnit);
        return { ...curve, fn, error: null };
      } catch (err: unknown) {
        return {
          ...curve,
          fn: null,
          error: err instanceof Error ? err.message : 'Invalid syntax',
        };
      }
    });
  }, [curves, angleUnit]);

  const primaryCurve = compiledCurves.find((c) => c.visible && c.fn !== null) ?? null;

  const integralValue = useMemo(() => {
    if (!showIntegral || !primaryCurve?.fn) return null;
    return numericalIntegral(primaryCurve.fn, integralBounds.a, integralBounds.b);
  }, [showIntegral, primaryCurve, integralBounds]);

  const probeReadout = useMemo(() => {
    if (probeX === null || !primaryCurve?.fn) return null;
    const y = primaryCurve.fn(probeX);
    const dy = numericalDerivative(primaryCurve.fn, probeX);
    return { x: probeX, y, dy };
  }, [probeX, primaryCurve]);

  const drawGraph = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    const { xMin, xMax, yMin, yMax } = viewport;

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
    const toPxY = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;

    // Background
    ctx.fillStyle = '#060A11';
    ctx.fillRect(0, 0, w, h);

    // Compute nice grid spacing
    const niceStep = (range: number, targetLines = 8) => {
      const raw = range / targetLines;
      const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
      const norm = raw / pow10;
      const step = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
      return step * pow10;
    };

    const xStep = niceStep(xMax - xMin, Math.max(6, Math.floor(w / 85)));
    const yStep = niceStep(yMax - yMin, Math.max(5, Math.floor(h / 75)));

    // Gridlines
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';

    const firstX = Math.ceil(xMin / xStep) * xStep;
    for (let gx = firstX; gx <= xMax; gx += xStep) {
      const px = toPxX(gx);
      ctx.strokeStyle = Math.abs(gx) < xStep * 1e-4 ? '#334155' : '#111B2B';
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();

      if (Math.abs(gx) > xStep * 1e-4) {
        const labelY = Math.min(Math.max(toPxY(0) + 13, 14), h - 6);
        ctx.fillStyle = '#64748B';
        ctx.textAlign = 'center';
        ctx.fillText(String(Number(gx.toPrecision(4))), px, labelY);
      }
    }

    const firstY = Math.ceil(yMin / yStep) * yStep;
    for (let gy = firstY; gy <= yMax; gy += yStep) {
      const py = toPxY(gy);
      ctx.strokeStyle = Math.abs(gy) < yStep * 1e-4 ? '#334155' : '#111B2B';
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();

      if (Math.abs(gy) > yStep * 1e-4) {
        const labelX = Math.min(Math.max(toPxX(0) + 6, 8), w - 34);
        ctx.fillStyle = '#64748B';
        ctx.textAlign = 'left';
        ctx.fillText(String(Number(gy.toPrecision(4))), labelX, py - 3);
      }
    }

    // Major X / Y axes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.25;
    if (xMin <= 0 && xMax >= 0) {
      const ox = toPxX(0);
      ctx.beginPath();
      ctx.moveTo(ox, 0);
      ctx.lineTo(ox, h);
      ctx.stroke();
    }
    if (yMin <= 0 && yMax >= 0) {
      const oy = toPxY(0);
      ctx.beginPath();
      ctx.moveTo(0, oy);
      ctx.lineTo(w, oy);
      ctx.stroke();
    }

    // Shaded Definite Integral on Primary Curve
    if (showIntegral && primaryCurve?.fn) {
      const a = Math.min(integralBounds.a, integralBounds.b);
      const b = Math.max(integralBounds.a, integralBounds.b);
      const pxStart = Math.max(0, toPxX(a));
      const pxEnd = Math.min(w, toPxX(b));
      const zeroY = toPxY(0);

      if (pxEnd > pxStart) {
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.beginPath();
        ctx.moveTo(pxStart, zeroY);
        const samples = Math.max(40, Math.round(pxEnd - pxStart));
        for (let i = 0; i <= samples; i++) {
          const px = pxStart + ((pxEnd - pxStart) * i) / samples;
          const x = xMin + (px / w) * (xMax - xMin);
          const y = primaryCurve.fn(x);
          if (y !== null) {
            ctx.lineTo(px, toPxY(y));
          }
        }
        ctx.lineTo(pxEnd, zeroY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Plot all visible curves
    const totalSamples = Math.max(400, Math.round(w * 1.5));
    for (const curve of compiledCurves) {
      if (!curve.visible || !curve.fn) continue;
      ctx.save();
      ctx.strokeStyle = curve.color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();

      let drawing = false;
      let prevPxY = 0;
      for (let i = 0; i <= totalSamples; i++) {
        const px = (i / totalSamples) * w;
        const x = xMin + (i / totalSamples) * (xMax - xMin);
        const y = curve.fn(x);
        if (y === null || !Number.isFinite(y)) {
          drawing = false;
          continue;
        }
        const py = toPxY(y);
        // Break line on vertical asymptotes
        if (drawing && Math.abs(py - prevPxY) > h * 0.85) {
          drawing = false;
        }
        if (!drawing) {
          ctx.moveTo(px, py);
          drawing = true;
        } else {
          ctx.lineTo(px, py);
        }
        prevPxY = py;
      }
      ctx.stroke();
      ctx.restore();
    }

    // Optional Derivative dashed overlay on Primary Curve
    if (showDerivative && primaryCurve?.fn) {
      ctx.save();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      let drawing = false;
      let prevPy = 0;
      for (let i = 0; i <= totalSamples; i++) {
        const px = (i / totalSamples) * w;
        const x = xMin + (i / totalSamples) * (xMax - xMin);
        const dy = numericalDerivative(primaryCurve.fn, x);
        if (dy === null || !Number.isFinite(dy)) {
          drawing = false;
          continue;
        }
        const py = toPxY(dy);
        if (drawing && Math.abs(py - prevPy) > h * 0.85) {
          drawing = false;
        }
        if (!drawing) {
          ctx.moveTo(px, py);
          drawing = true;
        } else {
          ctx.lineTo(px, py);
        }
        prevPy = py;
      }
      ctx.stroke();
      ctx.restore();
    }

    // Crosshair Probe
    if (probeX !== null) {
      const px = toPxX(probeX);
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();

      if (primaryCurve?.fn) {
        const y = primaryCurve.fn(probeX);
        if (y !== null) {
          const py = toPxY(y);
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(w, py);
          ctx.stroke();

          ctx.fillStyle = primaryCurve.color;
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#060A11';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }, [viewport, compiledCurves, primaryCurve, showDerivative, showIntegral, integralBounds, probeX]);

  useEffect(() => {
    drawGraph();
  }, [drawGraph]);

  useEffect(() => {
    const onResize = () => drawGraph();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawGraph]);

  const zoomBy = (factor: number) => {
    setViewport((vp) => {
      const cx = (vp.xMin + vp.xMax) / 2;
      const cy = (vp.yMin + vp.yMax) / 2;
      const hw = ((vp.xMax - vp.xMin) / 2) * factor;
      const hh = ((vp.yMax - vp.yMin) / 2) * factor;
      return { xMin: cx - hw, xMax: cx + hw, yMin: cy - hh, yMax: cy + hh };
    });
  };

  const resetView = () => {
    setViewport({ xMin: -10, xMax: 10, yMin: -6, yMax: 6 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.15 : 0.87;
    const canvas = canvasRef.current;
    if (!canvas) {
      zoomBy(factor);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = 1 - (e.clientY - rect.top) / rect.height;
    setViewport((vp) => {
      const anchorX = vp.xMin + rx * (vp.xMax - vp.xMin);
      const anchorY = vp.yMin + ry * (vp.yMax - vp.yMin);
      const newW = (vp.xMax - vp.xMin) * factor;
      const newH = (vp.yMax - vp.yMin) * factor;
      return {
        xMin: anchorX - rx * newW,
        xMax: anchorX + (1 - rx) * newW,
        yMin: anchorY - ry * newH,
        yMax: anchorY + (1 - ry) * newH,
      };
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { clientX: e.clientX, clientY: e.clientY, vp: { ...viewport } };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const worldX = viewport.xMin + ((e.clientX - rect.left) / rect.width) * (viewport.xMax - viewport.xMin);
    setProbeX(worldX);

    if (isDragging && dragStartRef.current) {
      const { clientX, clientY, vp } = dragStartRef.current;
      const dx = ((e.clientX - clientX) / rect.width) * (vp.xMax - vp.xMin);
      const dy = ((e.clientY - clientY) / rect.height) * (vp.yMax - vp.yMin);
      setViewport({
        xMin: vp.xMin - dx,
        xMax: vp.xMax - dx,
        yMin: vp.yMin + dy,
        yMax: vp.yMax + dy,
      });
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const addCurve = () => {
    if (curves.length >= 4) return;
    setCurves((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        expr: 'cos(x)',
        color: CURVE_COLORS[prev.length % CURVE_COLORS.length],
        visible: true,
      },
    ]);
  };

  return (
    <section
      aria-label="2D Function Plotter"
      className="bg-[#0B111C] border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                setCurves(
                  preset.exprs.map((expr, idx) => ({
                    id: `p-${idx}-${Date.now()}`,
                    expr,
                    color: CURVE_COLORS[idx % CURVE_COLORS.length],
                    visible: true,
                  }))
                )
              }
              className="px-2.5 py-1 text-xs text-slate-300 hover:text-sky-300 bg-[#0E1624] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowDerivative((d) => !d)}
            className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showDerivative
                ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                : 'bg-[#0E1624] text-slate-300 border-slate-800 hover:text-sky-300'
            }`}
          >
            f&apos;(x)
          </button>
          <button
            type="button"
            onClick={() => setShowIntegral((s) => !s)}
            className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showIntegral
                ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                : 'bg-[#0E1624] text-slate-300 border-slate-800 hover:text-sky-300'
            }`}
          >
            ∫[a,b]
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.75)}
            aria-label="Zoom in"
            className="p-1.5 bg-[#0E1624] border border-slate-800 rounded-lg text-slate-300 hover:text-sky-300 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1.33)}
            aria-label="Zoom out"
            className="p-1.5 bg-[#0E1624] border border-slate-800 rounded-lg text-slate-300 hover:text-sky-300 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset view"
            className="p-1.5 bg-[#0E1624] border border-slate-800 rounded-lg text-slate-300 hover:text-sky-300 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Canvas Stage */}
      <div className="relative rounded-xl overflow-hidden border border-slate-800/90 bg-[#060A11]">
        <canvas
          ref={canvasRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            handlePointerUp();
            setProbeX(null);
          }}
          className={`w-full h-[320px] sm:h-[380px] block touch-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-crosshair'
          }`}
        />

        {/* Corner Coordinate Probe HUD */}
        <div className="pointer-events-none absolute top-3 left-3 bg-[#080D14]/90 border border-slate-800/90 rounded-lg px-3 py-1.5 font-mono tabular-nums text-[11px] text-slate-200 flex items-center gap-3">
          <Crosshair className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          {probeReadout ? (
            <>
              <span>x = {probeReadout.x.toFixed(3)}</span>
              <span className="text-sky-300">
                y = {probeReadout.y !== null ? probeReadout.y.toFixed(4) : 'undef'}
              </span>
              {probeReadout.dy !== null && (
                <span className="text-slate-400">slope = {probeReadout.dy.toFixed(3)}</span>
              )}
            </>
          ) : (
            <span className="text-slate-400">Drag to pan · Scroll to zoom · Hover to trace</span>
          )}
        </div>

        {/* Integral Readout HUD */}
        {showIntegral && (
          <div className="absolute bottom-3 left-3 bg-[#080D14]/95 border border-slate-800 rounded-lg px-3 py-2 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
            <span className="text-sky-300">∫ dx</span>
            <label className="flex items-center gap-1 text-slate-400">
              a:
              <input
                type="number"
                step="0.5"
                value={integralBounds.a}
                onChange={(e) =>
                  setIntegralBounds((b) => ({ ...b, a: Number(e.target.value) || 0 }))
                }
                className="w-14 bg-[#0C1320] border border-slate-700 rounded px-1.5 py-0.5 text-slate-100"
              />
            </label>
            <label className="flex items-center gap-1 text-slate-400">
              b:
              <input
                type="number"
                step="0.5"
                value={integralBounds.b}
                onChange={(e) =>
                  setIntegralBounds((b) => ({ ...b, b: Number(e.target.value) || 0 }))
                }
                className="w-14 bg-[#0C1320] border border-slate-700 rounded px-1.5 py-0.5 text-slate-100"
              />
            </label>
            <span className="text-slate-100 font-semibold">
              = {integralValue !== null ? integralValue.toFixed(5) : 'undef'}
            </span>
          </div>
        )}
      </div>

      {/* Function Equations List */}
      <div className="flex flex-col gap-2">
        {compiledCurves.map((curve, idx) => (
          <div
            key={curve.id}
            className="flex items-center gap-2 bg-[#060A11] border border-slate-800/80 rounded-xl px-3 py-2"
          >
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: curve.color }}
              aria-hidden="true"
            />
            <span className="font-mono text-xs text-slate-400 shrink-0">f{idx + 1}(x) =</span>
            <input
              type="text"
              value={curve.expr}
              onChange={(e) => {
                const val = e.target.value;
                setCurves((prev) =>
                  prev.map((c) => (c.id === curve.id ? { ...c, expr: val } : c))
                );
              }}
              placeholder="e.g. sin(x) * x"
              className="flex-1 bg-transparent font-mono text-sm text-slate-100 focus:outline-none min-w-0"
            />
            {curve.error && curve.expr.trim() && (
              <span className="text-[11px] font-mono text-amber-400 shrink-0">{curve.error}</span>
            )}
            <button
              type="button"
              onClick={() =>
                setCurves((prev) =>
                  prev.map((c) => (c.id === curve.id ? { ...c, visible: !c.visible } : c))
                )
              }
              aria-label={curve.visible ? 'Hide curve' : 'Show curve'}
              className="p-1.5 text-slate-400 hover:text-sky-300 cursor-pointer"
            >
              {curve.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
            {curves.length > 1 && (
              <button
                type="button"
                onClick={() => setCurves((prev) => prev.filter((c) => c.id !== curve.id))}
                aria-label="Remove curve"
                className="p-1.5 text-slate-500 hover:text-amber-400 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}

        {curves.length < 4 && (
          <button
            type="button"
            onClick={addCurve}
            className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-300 bg-[#0E1624] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Function</span>
          </button>
        )}
      </div>
    </section>
  );
}
