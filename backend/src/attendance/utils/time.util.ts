export function parseHHmmToDate(baseDate: Date, hhmm: string): Date {
  const [hh, mm] = hhmm.split(":").map((v) => parseInt(v, 10));
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) {
    throw new Error(`Invalid time format: ${hhmm}. Expected HH:mm`);
  }
  const d = new Date(baseDate);
  d.setHours(hh, mm, 0, 0);
  return d;
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function minutesDiff(later: Date, earlier: Date): number {
  return Math.max(0, Math.floor((later.getTime() - earlier.getTime()) / 60000));
}

