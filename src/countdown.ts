export function countdownText(now: Date, start: string, end: string): string {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((Date.parse(start) - today) / 86_400_000);
  if (days > 0) return `${days} ${days === 1 ? 'day' : 'days'} to go`;
  return today <= Date.parse(end) ? "We're there!" : 'See you next season';
}
