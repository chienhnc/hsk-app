// Human-readable Vietnamese durations for answer buttons and stats.
export function formatInterval(secs: number): string {
  if (secs < 60) return "<1 phút";
  const m = secs / 60;
  if (m < 60) return `${Math.round(m)} phút`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)} giờ`;
  const d = h / 24;
  if (d < 30) return `${Math.round(d)} ngày`;
  const mo = d / 30;
  if (mo < 12) return `${Math.round(mo)} tháng`;
  return `${(d / 365).toFixed(1)} năm`;
}
