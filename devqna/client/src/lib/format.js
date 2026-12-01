const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

export function timeAgo(date) {
  const seconds = (Date.now() - new Date(date).getTime()) / 1000;
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit);
  }
  return 'just now';
}

export const daysSince = (date) => Math.floor((Date.now() - new Date(date).getTime()) / 86400000);

export const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;

export function duration(hours) {
  if (hours === null || hours === undefined) return 'No answers yet';
  if (hours < 1) return 'Under 1 hour';
  if (hours < 48) return plural(Math.round(hours), 'hour');
  return plural(Math.round(hours / 24), 'day');
}
