"use client";

import { useRef, useState } from "react";

export type Series = { key: string; label: string; color: string; values: number[] };

const W = 720;
const H = 240;
const PAD = { top: 16, right: 64, bottom: 28, left: 12 }; // RTL: time runs right → left, value axis on the right

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));

/** Smooth path through points (monotone-ish cubic, no overshoot below the baseline). */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

/**
 * Line chart with a crosshair tooltip: one shared y-axis, 2px lines, end labels with the latest value,
 * a legend, and a table fallback for screen readers. `labels` are the x positions (e.g. day numbers).
 */
export function TrendChart({ series, labels, title }: { series: Series[]; labels: string[]; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const n = labels.length;
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.12;
  const x = (i: number) => W - PAD.right - (n <= 1 ? 0 : (i * (W - PAD.left - PAD.right)) / (n - 1));
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const step = Math.max(1, Math.ceil(n / 8));

  const onMove = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((W - PAD.right - px) / (W - PAD.left - PAD.right)) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };

  return (
    <figure className="m-0">
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-ink-soft" aria-hidden>
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-2">
            <span className="h-[3px] w-4 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="relative" dir="ltr">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto touch-none select-none"
          role="img"
          aria-label={title}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#E7ECEA" strokeDasharray={t ? "3 5" : undefined} />
              <text x={W - PAD.right + 10} y={y(t) + 4} textAnchor="start" fontSize="11" fill="#7B8883">
                {short(t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            i % step === 0 || i === n - 1 ? (
              <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#7B8883">
                {l}
              </text>
            ) : null,
          )}
          {series.map((s, si) => {
            const pts = s.values.map((v, i) => [x(i), y(v)] as [number, number]);
            const area = `${smooth(pts)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`;
            return (
              <g key={s.key}>
                {si === 0 && <path d={area} style={{ fill: s.color }} opacity="0.08" />}
                <path d={smooth(pts)} fill="none" style={{ stroke: s.color }} strokeWidth="2.25" strokeLinecap="round" />
              </g>
            );
          })}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="#13201B" strokeOpacity="0.25" />
              {series.map((s) => (
                <circle key={s.key} cx={x(hover)} cy={y(s.values[hover])} r="5" style={{ fill: s.color }} stroke="#fff" strokeWidth="2" />
              ))}
            </g>
          )}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-xl bg-ink px-3 py-2 text-[12px] text-white shadow-lg"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > n / 2 ? "5%" : "-105%"})` }}
            dir="rtl"
          >
            <p className="mb-1 text-white/60">يوم {labels[hover]}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-2 whitespace-nowrap">
                <span className="h-[3px] w-3 rounded-full" style={{ background: s.color }} />
                <strong className="font-semibold">{fmt(s.values[hover])}</strong>
                <span className="text-white/70">{s.label}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>اليوم</th>
            {series.map((s) => (
              <th key={s.key}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((l, i) => (
            <tr key={l}>
              <td>{l}</td>
              {series.map((s) => (
                <td key={s.key}>{fmt(s.values[i])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Single-series bars with a per-bar tooltip; values printed above each bar (the series color is low-contrast). */
export function BarChart({ data, color, title }: { data: { label: string; value: number }[]; color: string; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="m-0">
      <div className="flex h-44 items-end gap-3" role="img" aria-label={title}>
        {data.map((d, i) => (
          <button
            key={d.label}
            type="button"
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5 outline-none"
            aria-label={`${d.label}: ${fmt(d.value)} د.ع`}
          >
            <span className={`text-[11px] font-medium transition-colors ${hover === i ? "text-ink" : "text-ink-faint"}`}>{d.value ? short(d.value) : ""}</span>
            <span
              className="w-full max-w-9 rounded-t-[6px] rounded-b-[2px] transition-opacity duration-150"
              style={{ height: `${Math.max(3, (d.value / max) * 100)}%`, background: d.value ? color : "#E7ECEA", opacity: hover === null || hover === i ? 1 : 0.45 }}
            />
            <span className="text-[11.5px] text-ink-faint">{d.label}</span>
            {hover === i && (
              <span className="pointer-events-none absolute -top-9 z-10 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-[12px] text-white">
                {fmt(d.value)} د.ع
              </span>
            )}
          </button>
        ))}
      </div>
    </figure>
  );
}
