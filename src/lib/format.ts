/** 120 → "120m", 1340 → "1.3km" */
export function formatDistance(meters?: number) {
  if (meters === undefined) return "";
  return meters < 1000 ? `${Math.round(meters)}m` : `${(meters / 1000).toFixed(1)}km`;
}
