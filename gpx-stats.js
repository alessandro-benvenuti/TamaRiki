'use strict';

const ASCENT_THRESHOLD_M = 3;
const ASCENT_EPSILON = 1e-9;
const MAX_PLAUSIBLE_KMH = 130;

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function hasValidCoords(point) {
  return (
    point !== null &&
    typeof point === 'object' &&
    Array.isArray(point.coords) &&
    point.coords.length >= 2 &&
    isFiniteNumber(point.coords[0]) &&
    isFiniteNumber(point.coords[1])
  );
}

const SPEED_WINDOW_MS = 5000;

// Distanza cumulata lungo la traccia, senza tagliare le curve. Per orari
// irregolari interpoliamo solo la parte di intervallo dentro la finestra.
// Il massimo ha almeno un estremo su un campione: proviamo entrambi i versi.
function peakSpeed(segment, metersBetween) {
  const distances = new Float64Array(segment.length);
  let peak = null;
  let start = 0;
  function scan(first, last, step) {
    let left = first;
    for (let right = first; right !== last + step; right += step) {
      const edge = segment[right].time - step * SPEED_WINDOW_MS;
      if (step * (edge - segment[first].time) < 0) continue;
      while (step * (segment[left + step].time - edge) <= 0) left += step;
      const ratio = (edge - segment[left].time) / (segment[left + step].time - segment[left].time);
      const base = distances[left] + ratio * (distances[left + step] - distances[left]);
      const kmh = step * (distances[right] - base) * 3600 / SPEED_WINDOW_MS;
      if (peak === null || kmh > peak) peak = kmh;
    }
  }
  function finish(end) {
    if (end <= start || segment[end].time - segment[start].time < SPEED_WINDOW_MS) return;
    scan(start, end, 1);
    scan(end, start, -1);
  }
  for (let i = 1; i < segment.length; i++) {
    const a = segment[i - 1], b = segment[i];
    const dt = isFiniteNumber(a?.time) && isFiniteNumber(b?.time) ? b.time - a.time : 0;
    // Non inventare velocità attraverso pause, buchi GPS o salti impossibili.
    if (dt > 0 && dt <= SPEED_WINDOW_MS && hasValidCoords(a) && hasValidCoords(b)) {
      const meters = metersBetween(a.coords, b.coords);
      if (isFiniteNumber(meters) && meters >= 0 && meters * 3600 <= MAX_PLAUSIBLE_KMH * dt) {
        distances[i] = distances[i - 1] + meters;
        continue;
      }
    }
    finish(i - 1);
    start = i;
  }
  finish(segment.length - 1);
  return peak;
}

function gpxStats(segments, metersBetween) {
  if (!Array.isArray(segments)) {
    return { ascentMeters: null, maxKmh: null };
  }

  const canMeasureDistance = typeof metersBetween === 'function';
  let totalAscent = 0;
  let hasValidElePair = false;
  let maxSpeedKmh = null;

  for (let s = 0; s < segments.length; s++) {
    const segment = segments[s];
    if (!Array.isArray(segment) || segment.length === 0) {
      continue;
    }

    let refEle = null;

    for (let i = 0; i < segment.length; i++) {
      const curr = segment[i];
      const currEle =
        curr !== null && typeof curr === 'object' && isFiniteNumber(curr.ele)
          ? curr.ele
          : null;

      if (currEle === null) {
        refEle = null;
      } else if (refEle === null) {
        refEle = currEle;
      } else {
        hasValidElePair = true;
        const deltaEle = currEle - refEle;
        if (deltaEle >= ASCENT_THRESHOLD_M - ASCENT_EPSILON) {
          totalAscent += deltaEle;
          refEle = currEle;
        } else if (deltaEle <= -(ASCENT_THRESHOLD_M - ASCENT_EPSILON)) {
          refEle = currEle;
        }
      }

    }
    if (canMeasureDistance) {
      const peak = peakSpeed(segment, metersBetween);
      if (peak !== null && (maxSpeedKmh === null || peak > maxSpeedKmh)) maxSpeedKmh = peak;
    }
  }

  return {
    ascentMeters: hasValidElePair ? Math.round(totalAscent) : null,
    maxKmh: maxSpeedKmh !== null ? Math.round(maxSpeedKmh * 10) / 10 : null
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = gpxStats;
  module.exports.gpxStats = gpxStats;
}
