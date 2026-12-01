import React from 'react';
import {
  JALALI_MONTHS,
  addDaysISO,
  getTodayISO,
  isoToJalaali,
  jalaaliMonthLength,
  jalaaliToISO,
  toPersianDigits,
} from '../../utils/jalali';

interface JalaliDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (iso: string) => void;
  persianDigits?: boolean;
  label?: string;
  allowClear?: boolean;
}

export const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  value,
  onChange,
  persianDigits = true,
  label,
  allowClear = false,
}) => {
  const today = getTodayISO();
  const effectiveISO = value || today;
  const j = isoToJalaali(effectiveISO);
  const maxDay = jalaaliMonthLength(j.jy, j.jm);
  const years = [j.jy - 1, j.jy, j.jy + 1, j.jy + 2];

  const handlePartsChange = (jy: number, jm: number, jd: number) => {
    const safeDay = Math.min(jd, jalaaliMonthLength(jy, jm));
    onChange(jalaaliToISO(jy, jm, safeDay));
  };

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {label}
          </label>
          {allowClear && value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline min-h-[28px] px-1"
            >
              حذف تاریخ
            </button>
          )}
        </div>
      )}

      {/* Quick Jalali shortcuts */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: 'امروز', iso: today },
          { label: 'فردا', iso: addDaysISO(today, 1) },
          { label: '۳ روز بعد', iso: addDaysISO(today, 3) },
          { label: 'هفته آینده', iso: addDaysISO(today, 7) },
        ].map((opt) => {
          const active = value === opt.iso;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => onChange(opt.iso)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Day / Month / Year selectors */}
      <div className="grid grid-cols-3 gap-2">
        <select
          aria-label="روز"
          value={j.jd}
          onChange={(e) => handlePartsChange(j.jy, j.jm, Number(e.target.value))}
          className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {toPersianDigits(d, persianDigits)}
            </option>
          ))}
        </select>

        <select
          aria-label="ماه"
          value={j.jm}
          onChange={(e) => handlePartsChange(j.jy, Number(e.target.value), j.jd)}
          className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {JALALI_MONTHS.map((name, idx) => (
            <option key={name} value={idx + 1}>
              {name}
            </option>
          ))}
        </select>

        <select
          aria-label="سال"
          value={j.jy}
          onChange={(e) => handlePartsChange(Number(e.target.value), j.jm, j.jd)}
          className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {toPersianDigits(y, persianDigits)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
