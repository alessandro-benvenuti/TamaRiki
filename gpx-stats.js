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

      if (i > 0 && canMeasureDistance) {
        const prev = segment[i - 1];
        if (
          hasValidCoords(prev) &&
          hasValidCoords(curr) &&
          isFiniteNumber(prev.time) &&
          isFiniteNumber(curr.time)
        ) {
          const dtMs = curr.time - prev.time;
          if (dtMs > 0) {
            const meters = metersBetween(prev.coords, curr.coords);
            if (isFiniteNumber(meters) && meters >= 0) {
              const kmh = (meters * 3600) / dtMs;
              if (Number.isFinite(kmh) && kmh <= MAX_PLAUSIBLE_KMH) {
                if (maxSpeedKmh === null || kmh > maxSpeedKmh) {
                  maxSpeedKmh = kmh;
                }
              }
            }
          }
        }
      }
    }
  }

  return {
    ascentMeters: hasValidElePair ? Math.round(totalAscent) : null,
    maxKmh: maxSpeedKmh !== null ? Math.round(maxSpeedKmh) : null
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = gpxStats;
  module.exports.gpxStats = gpxStats;
}
