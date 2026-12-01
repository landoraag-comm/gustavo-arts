"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { clsx } from "clsx";

/** Largura real do contêiner (para o SVG desenhar texto nítido, sem esticar). */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function niceMax(v: number) {
  if (v <= 0) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/** Eixo com passos "redondos" (1, 2, 5, 10…), no máximo ~5 linhas. */
export function niceTicks(v: number) {
  const raw = Math.max(v, 1) / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * p).find((x) => x >= raw) ?? 10 * p;
  const s = Math.max(1, step);
  const max = Math.max(s, Math.ceil(Math.max(v, 1) / s) * s);
  return { max, ticks: Array.from({ length: Math.round(max / s) + 1 }, (_, i) => i * s) };
}

export interface Series {
  id: string;
  name: string;
  color: string;
  values: number[];
}

export function Legend({ series }: { series: { id: string; name: string; color: string }[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-bone/70">
      {series.map((s) => (
        <li key={s.id} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

export function Tooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 90), Math.max(90, width - 90));
  return (
    <div
      className="pointer-events-none absolute z-10 w-44 -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-ink/95 px-3 py-2 text-xs shadow-2xl"
      style={{ left, top: y - 10 }}
    >
      {children}
    </div>
  );
}

/** Barras empilhadas por categoria (dias ou horas), com dica ao passar o mouse/tocar. */
export function StackedBars({
  labels,
  fullLabels,
  series,
  format,
  height = 260,
}: {
  labels: string[];
  fullLabels?: string[];
  series: Series[];
  format: (v: number) => string;
  height?: number;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const padL = 44;
  const padB = 26;
  const padT = 10;
  const n = labels.length;
  const totals = labels.map((_, i) => series.reduce((s, x) => s + (x.values[i] ?? 0), 0));
  const { max, ticks } = niceTicks(Math.max(...totals, 0));
  const plotW = Math.max(0, width - padL - 4);
  const plotH = height - padB - padT;
  const band = n ? plotW / n : 0;
  const barW = Math.max(2, Math.min(36, band * 0.64));
  const y = (v: number) => padT + plotH - (v / max) * plotH;
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plotW / 46))));

  return (
    <div ref={ref} className="relative w-full select-none" onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Gráfico de barras">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={width - 4} y1={y(t)} y2={y(t)} stroke="var(--color-line)" />
              <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-mute text-[10px] tabular-nums">
                {format(t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) => {
            const cx = padL + band * i + band / 2;
            let acc = 0;
            const segs = series
              .map((s) => ({ s, v: s.values[i] ?? 0 }))
              .filter((x) => x.v > 0);
            const dim = hover !== null && hover !== i;
            return (
              <g key={i} opacity={dim ? 0.35 : 1} style={{ transition: "opacity .15s" }}>
                {segs.map(({ s, v }, k) => {
                  const y0 = y(acc);
                  acc += v;
                  const y1 = y(acc);
                  const top = k === segs.length - 1;
                  const h = Math.max(0, y0 - y1 - (top ? 0 : 2));
                  const x0 = cx - barW / 2;
                  if (!top) return <rect key={s.id} x={x0} y={y0 - h} width={barW} height={h} fill={s.color} />;
                  const r = Math.min(4, barW / 2, h);
                  return (
                    <path
                      key={s.id}
                      fill={s.color}
                      d={`M${x0},${y0} V${y1 + r} Q${x0},${y1} ${x0 + r},${y1} H${x0 + barW - r} Q${x0 + barW},${y1} ${x0 + barW},${y1 + r} V${y0} Z`}
                    />
                  );
                })}
                {i % every === 0 && (
                  <text x={cx} y={height - 8} textAnchor="middle" className="fill-mute text-[10px] tabular-nums">
                    {l}
                  </text>
                )}
                {/* área de toque maior que a barra */}
                <rect
                  x={padL + band * i}
                  y={padT}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHover(i)}
                  onClick={() => setHover(i)}
                />
              </g>
            );
          })}
          <line x1={padL} x2={width - 4} y1={y(0)} y2={y(0)} stroke="var(--color-mute)" strokeOpacity={0.5} />
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tooltip x={padL + band * hover + band / 2} y={y(totals[hover])} width={width}>
          <p className="mb-1 font-medium text-bone first-letter:uppercase">{fullLabels?.[hover] ?? labels[hover]}</p>
          {series
            .filter((s) => (s.values[hover] ?? 0) > 0)
            .map((s) => (
              <p key={s.id} className="flex items-center gap-1.5 text-bone/70">
                <span className="h-2 w-2 rounded-[2px]" style={{ background: s.color }} />
                <span className="flex-1 truncate">{s.name}</span>
                <span className="tabular-nums text-bone">{format(s.values[hover])}</span>
              </p>
            ))}
          {series.length > 1 && (
            <p className="mt-1 flex justify-between border-t border-line pt-1 text-bone">
              Total <span className="tabular-nums">{format(totals[hover])}</span>
            </p>
          )}
          {totals[hover] === 0 && <p className="text-mute">Nenhum atendimento</p>}
        </Tooltip>
      )}
    </div>
  );
}

/** Barras horizontais com rótulo direto (serviços mais feitos etc.). */
export function HBars({
  rows,
  color = "var(--color-gold)",
}: {
  rows: { id: string; label: string; value: number; note?: string; detail?: string }[];
  color?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5" onMouseLeave={() => setHover(null)}>
      {rows.map((r) => (
        <li
          key={r.id}
          className={clsx("relative transition-opacity", hover && hover !== r.id && "opacity-40")}
          onMouseEnter={() => setHover(r.id)}
          onClick={() => setHover(r.id)}
        >
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums text-bone/80">
              {r.value}
              {r.note && <span className="ml-2 text-xs text-mute">{r.note}</span>}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-bone/[0.04]">
            <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </div>
          {hover === r.id && r.detail && (
            <div className="pointer-events-none absolute right-0 top-full z-10 mt-1 rounded-lg border border-line bg-ink/95 px-2.5 py-1.5 text-xs text-bone/80 shadow-xl">
              {r.detail}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Mapa de calor dia da semana × hora (uma só cor, do fundo ao dourado). */
export function Heatmap({
  rows,
  cols,
  values,
  describe,
}: {
  rows: string[];
  cols: string[];
  values: number[][];
  describe: (r: number, c: number, v: number) => string;
}) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const max = Math.max(1, ...values.flat());
  return (
    <div className="no-scrollbar overflow-x-auto">
      <div className="relative min-w-[34rem]" onMouseLeave={() => setHover(null)}>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: `3rem repeat(${cols.length}, minmax(0,1fr))` }}>
          <span />
          {cols.map((c) => (
            <span key={c} className="pb-1 text-center text-[10px] tabular-nums text-mute">
              {c}
            </span>
          ))}
          {rows.map((r, ri) => (
            <div key={r} className="contents">
              <span className="pr-2 text-right text-[11px] leading-7 text-mute">{r}</span>
              {cols.map((c, ci) => {
                const v = values[ri][ci];
                const f = v / max;
                const on = hover?.[0] === ri && hover?.[1] === ci;
                return (
                  <button
                    key={c}
                    onMouseEnter={() => setHover([ri, ci])}
                    onFocus={() => setHover([ri, ci])}
                    onClick={() => setHover([ri, ci])}
                    aria-label={describe(ri, ci, v)}
                    className={clsx("h-7 rounded-[4px] transition", on && "ring-2 ring-bone")}
                    style={{ background: v ? `color-mix(in srgb, var(--heat) ${Math.round((0.12 + f * 0.88) * 100)}%, transparent)` : "var(--color-line)" }}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <p className="mt-3 h-4 text-xs text-bone/70">{hover ? describe(hover[0], hover[1], values[hover[0]][hover[1]]) : "Passe o mouse ou toque num quadrado."}</p>
      </div>
    </div>
  );
}
