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

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Time between two German dates, for example "12 Tage", "5 Monate" or "8 Jahre, 3 Monate". Undefined if a date is missing. */
export function timeSpan(from: string, to = germanDate(new Date())): string | undefined {
  if (![from, to].every((date) => /^\d{2}\.\d{2}\.\d{4}$/.test(date)) || sortableDate(from) > sortableDate(to)) return undefined;
  const [day, month, year] = from.split('.').map(Number) as [number, number, number];
  const [toDay, toMonth, toYear] = to.split('.').map(Number) as [number, number, number];
  const months = (toYear - year) * 12 + toMonth - month - (toDay < day ? 1 : 0);
  if (months < 1) return plural(Math.round((Date.UTC(toYear, toMonth - 1, toDay) - Date.UTC(year, month - 1, day)) / 86_400_000), 'Tag', 'Tage');
  if (months < 24) return plural(months, 'Monat', 'Monate');
  const rest = months % 12;
  return `${Math.floor(months / 12)} Jahre${rest ? `, ${plural(rest, 'Monat', 'Monate')}` : ''}`;
}

/** For example "vor 8 Monaten" */
export function timeAgo(date: string): string | undefined {
  const span = timeSpan(date);
  return span && `vor ${span.replace(/(Tag|Monat|Jahr)e\b/g, '$1en')}`;
}
