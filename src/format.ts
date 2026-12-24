export function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(1)} km · ${(meters / 1609.344).toFixed(1)} mi`;
}

export function formatDuration(seconds: number): string {
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
}
