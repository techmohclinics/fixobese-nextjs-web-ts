/**
 * Pure chart maths for FND-005 (no React, no data fetching, no domain rules).
 * Everything here is unit-tested; the components only draw what it returns.
 */

export type SeriesPoint = {
  label: string;
  /** `null` = no data for that point (the line breaks, nothing is interpolated). */
  value: number | null;
  /** Per-point (effective-dated) target; overrides the chart-level target. */
  target?: number;
};

/** "Over target" rule: value is strictly greater than target x (1 + overPercent/100). */
export type MarkerRule = { overPercent: number };
export const DEFAULT_MARKER_RULE: MarkerRule = { overPercent: 10 };

/**
 * True only when `value` is strictly greater than the threshold. Integer
 * arithmetic avoids float drift (1500 * 1.1 = 1650.0000000000002).
 */
export function isOverTarget(
  value: number | null,
  target: number | undefined,
  rule: MarkerRule = DEFAULT_MARKER_RULE,
) {
  if (value === null || target === undefined) return false;
  return value * 100 > target * (100 + rule.overPercent);
}

/** Runs of consecutive indices that have data. A `null` ends the run. */
export function splitSegments(values: (number | null)[]) {
  const segments: number[][] = [];
  let current: number[] = [];
  values.forEach((value, index) => {
    if (value === null) {
      if (current.length) segments.push(current);
      current = [];
    } else {
      current.push(index);
    }
  });
  if (current.length) segments.push(current);
  return segments;
}

/** Indices that have no data (they get the "·" marker). */
export function gapIndices(values: (number | null)[]) {
  return values.flatMap((value, index) => (value === null ? [index] : []));
}

export type Frame = {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};
export const DEFAULT_FRAME: Frame = {
  width: 640,
  height: 240,
  left: 44,
  right: 16,
  top: 16,
  bottom: 34,
};

export function plotSize(frame: Frame) {
  return {
    plotWidth: frame.width - frame.left - frame.right,
    plotHeight: frame.height - frame.top - frame.bottom,
  };
}

/** x of point `index` of `count` (a single point sits in the middle). */
export function xAt(
  index: number,
  count: number,
  frame: Frame = DEFAULT_FRAME,
) {
  const { plotWidth } = plotSize(frame);
  if (count < 2) return frame.left + plotWidth / 2;
  return frame.left + (plotWidth * index) / (count - 1);
}

/** y for `value` on a 0..max scale. */
export function yAt(value: number, max: number, frame: Frame = DEFAULT_FRAME) {
  const { plotHeight } = plotSize(frame);
  return frame.top + plotHeight - (Math.max(0, value) / max) * plotHeight;
}

/** A "nice" axis maximum above every value and target, never 0. */
export function axisMax(values: (number | null | undefined)[]) {
  const top = Math.max(
    1,
    ...values.filter((v): v is number => typeof v === "number"),
  );
  const magnitude = 10 ** Math.floor(Math.log10(top));
  const step = magnitude / 2;
  return Math.ceil((top * 1.05) / step) * step;
}

/** Which label indices to show so labels never overlap (always first and last). */
export function thinLabels(count: number, maxLabels: number) {
  if (count <= maxLabels) return Array.from({ length: count }, (_, i) => i);
  const step = Math.ceil((count - 1) / (maxLabels - 1));
  const shown: number[] = [];
  for (let i = 0; i < count; i += step) shown.push(i);
  if (shown[shown.length - 1] !== count - 1) {
    // Replace the last kept label when it would sit too close to the final one.
    if (count - 1 - shown[shown.length - 1] < step / 2) shown.pop();
    shown.push(count - 1);
  }
  return shown;
}

const fmt = (n: number) => Number(n.toFixed(2));

/** `M x y L x y ...` for one run of indices. */
export function linePath(
  indices: number[],
  count: number,
  values: (number | null)[],
  max: number,
  frame: Frame = DEFAULT_FRAME,
) {
  return indices
    .map(
      (index, i) =>
        `${i === 0 ? "M" : "L"}${fmt(xAt(index, count, frame))} ${fmt(
          yAt(values[index] as number, max, frame),
        )}`,
    )
    .join(" ");
}

/**
 * Stepped (effective-dated) target path: horizontal at the current target,
 * vertical step at the x of the point where the target changes. A constant
 * target renders as one straight line.
 */
export function steppedTargetPath(
  targets: (number | undefined)[],
  max: number,
  frame: Frame = DEFAULT_FRAME,
) {
  const count = targets.length;
  let path = "";
  let lastY: number | null = null;
  targets.forEach((target, index) => {
    if (target === undefined) return;
    const x = fmt(xAt(index, count, frame));
    const y = fmt(yAt(target, max, frame));
    if (lastY === null) path = `M${x} ${y}`;
    else if (y !== lastY) path += ` H${x} V${y}`;
    else path += ` H${x}`;
    lastY = y;
  });
  return path;
}

export type RingTone = "neutral" | "progress" | "complete";
/** Trainer FRD 2.2: grey at 0 %, yellow 1-99 %, blue at 100 %. */
export function ringTone(percent: number): RingTone {
  if (percent <= 0) return "neutral";
  if (percent >= 100) return "complete";
  return "progress";
}

export function percentOf(done: number, total: number) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

/** Step path for bars: each band is drawn at its own target, joined vertically. */
export function barTargetPath(
  targets: (number | undefined)[],
  max: number,
  frame: Frame = DEFAULT_FRAME,
) {
  const { plotWidth } = plotSize(frame);
  const band = targets.length ? plotWidth / targets.length : plotWidth;
  let path = "";
  let lastY: number | null = null;
  targets.forEach((target, index) => {
    if (target === undefined) return;
    const x0 = fmt(frame.left + band * index);
    const x1 = fmt(frame.left + band * (index + 1));
    const y = fmt(yAt(target, max, frame));
    if (lastY === null) path = `M${x0} ${y} H${x1}`;
    else if (y !== lastY) path += ` V${y} H${x1}`;
    else path += ` H${x1}`;
    lastY = y;
  });
  return path;
}
