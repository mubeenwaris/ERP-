export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function dateOnly(date: Date): Date {
  // Prisma @db.Date expects date-only; we still pass Date object.
  return startOfDay(date);
}

export function enumerateDatesInclusive(start: Date, end: Date): Date[] {
  const s = startOfDay(start);
  const e = startOfDay(end);
  if (e.getTime() < s.getTime()) return [];
  const out: Date[] = [];
  for (let d = new Date(s); d.getTime() <= e.getTime(); d.setDate(d.getDate() + 1)) {
    out.push(new Date(d));
  }
  return out;
}

export function calculateTotalDaysInclusive(start: Date, end: Date): number {
  return enumerateDatesInclusive(start, end).length;
}

