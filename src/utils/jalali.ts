// Pure, mathematically exact Jalali (Solar Hijri) <-> Gregorian calendar utilities

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

// Index 0 = Saturday (شنبه) in Persian week
export const PERSIAN_WEEKDAYS = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
];

export const PERSIAN_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number, enabled = true): string {
  const str = String(input);
  if (!enabled) return str;
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - div(a, b) * b;
}

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;

  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

export function isLeapJalaaliYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaaliYear(jy) ? 30 : 29;
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): { jy: number; jm: number; jd: number } {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      const jm = 1 + div(k, 31);
      const jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  const jm = 7 + div(k, 30);
  const jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export function toJalaali(gy: number, gm: number, gd: number): { jy: number; jm: number; jd: number } {
  return d2j(g2d(gy, gm, gd));
}

export function toGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
  return d2g(j2d(jy, jm, jd));
}

export function parseISODate(iso: string): { gy: number; gm: number; gd: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { gy: y || 2026, gm: m || 1, gd: d || 1 };
}

export function toISODate(gy: number, gm: number, gd: number): string {
  return `${String(gy).padStart(4, '0')}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

export function jalaaliToISO(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return toISODate(gy, gm, gd);
}

export function isoToJalaali(iso: string): { jy: number; jm: number; jd: number } {
  const { gy, gm, gd } = parseISODate(iso);
  return toJalaali(gy, gm, gd);
}

export function getTodayISO(): string {
  const now = new Date();
  return toISODate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDaysISO(iso: string, days: number): string {
  const { gy, gm, gd } = parseISODate(iso);
  const dt = new Date(gy, gm - 1, gd + days);
  return toISODate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  const t1 = Date.UTC(a.gy, a.gm - 1, a.gd);
  const t2 = Date.UTC(b.gy, b.gm - 1, b.gd);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

// 0 = Saturday (شنبه) ... 6 = Friday (جمعه)
export function getPersianWeekdayIndex(iso: string): number {
  const { gy, gm, gd } = parseISODate(iso);
  const jsDay = new Date(gy, gm - 1, gd).getDay(); // 0=Sun .. 6=Sat
  return (jsDay + 1) % 7;
}

export function formatJalaliShort(iso: string, persianDigits = true): string {
  const { jm, jd } = isoToJalaali(iso);
  return `${toPersianDigits(jd, persianDigits)} ${JALALI_MONTHS[jm - 1]}`;
}

export function formatJalaliDate(iso: string, persianDigits = true): string {
  const { jy, jm, jd } = isoToJalaali(iso);
  return `${toPersianDigits(jd, persianDigits)} ${JALALI_MONTHS[jm - 1]} ${toPersianDigits(jy, persianDigits)}`;
}

export function formatJalaliFull(iso: string, persianDigits = true): string {
  const wd = PERSIAN_WEEKDAYS[getPersianWeekdayIndex(iso)];
  return `${wd}، ${formatJalaliDate(iso, persianDigits)}`;
}

export function formatTimePersian(isoDateTime: string, persianDigits = true): string {
  const d = new Date(isoDateTime);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return toPersianDigits(`${h}:${m}`, persianDigits);
}

export function formatDurationFa(totalMinutes: number, persianDigits = true): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${toPersianDigits(m, persianDigits)} دقیقه`;
  if (m === 0) return `${toPersianDigits(h, persianDigits)} ساعت`;
  return `${toPersianDigits(h, persianDigits)} ساعت و ${toPersianDigits(m, persianDigits)} دقیقه`;
}

export function formatCountdownFa(targetISO: string, persianDigits = true): { label: string; days: number; urgency: 'overdue' | 'today' | 'soon' | 'normal' } {
  const today = getTodayISO();
  const days = diffDaysISO(today, targetISO);
  if (days < 0) {
    return { label: `${toPersianDigits(Math.abs(days), persianDigits)} روز گذشته`, days, urgency: 'overdue' };
  }
  if (days === 0) {
    return { label: 'امروز', days: 0, urgency: 'today' };
  }
  if (days === 1) {
    return { label: 'فردا', days: 1, urgency: 'soon' };
  }
  if (days <= 5) {
    return { label: `${toPersianDigits(days, persianDigits)} روز مانده`, days, urgency: 'soon' };
  }
  return { label: `${toPersianDigits(days, persianDigits)} روز مانده`, days, urgency: 'normal' };
}

export interface JalaliCalendarCell {
  iso: string;
  jy: number;
  jm: number;
  jd: number;
  inCurrentMonth: boolean;
}

export function getJalaliMonthGrid(jy: number, jm: number): JalaliCalendarCell[] {
  const firstDayISO = jalaaliToISO(jy, jm, 1);
  const startWeekday = getPersianWeekdayIndex(firstDayISO); // 0=Sat
  const daysInMonth = jalaaliMonthLength(jy, jm);

  const cells: JalaliCalendarCell[] = [];

  // Leading days from previous Jalali month
  for (let i = startWeekday; i > 0; i--) {
    const iso = addDaysISO(firstDayISO, -i);
    const j = isoToJalaali(iso);
    cells.push({ iso, ...j, inCurrentMonth: false });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = jalaaliToISO(jy, jm, d);
    cells.push({ iso, jy, jm, jd: d, inCurrentMonth: true });
  }

  // Trailing days to complete 6 rows (42) or 5 rows (35)
  const totalNeeded = cells.length <= 35 ? 35 : 42;
  const lastDayISO = jalaaliToISO(jy, jm, daysInMonth);
  const remaining = totalNeeded - cells.length;
  for (let i = 1; i <= remaining; i++) {
    const iso = addDaysISO(lastDayISO, i);
    const j = isoToJalaali(iso);
    cells.push({ iso, ...j, inCurrentMonth: false });
  }

  return cells;
}
