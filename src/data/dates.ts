/** Date in the notation of HI-Tier, for example "31.12.2026" */
export const germanDate = (date: Date) =>
  date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** "06.10.2024" becomes "20241006", so dates can be compared as text. */
export const sortableDate = (date: string) => date.split('.').reverse().join('');

export function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}
