// @/colors/withOpacity.ts
// adds see-through-ness to a 6-digit hex color: withOpacity('#9BDEAC', 0.4) -> '#9BDEAC66'.
// only works on 6-digit hex, not 'red' or 'rgba(...)'
export function withOpacity(hex: string, opacity: number): string {
  const alpha = Math.round(opacity * 255).toString(16).padStart(2, '0');
  return `${hex}${alpha}`;
}
