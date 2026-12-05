import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  UNIT_CATEGORIES,
  convertUnit,
  formatConvertedValue,
} from '../utils/converterEngine';

interface UnitConverterLabProps {
  onSendToCalculator?: (expr: string) => void;
}

export function UnitConverterLab({ onSendToCalculator }: UnitConverterLabProps) {
  const [categoryId, setCategoryId] = useState<string>('length');
  const [fromUnitId, setFromUnitId] = useState<string>('km');
  const [toUnitId, setToUnitId] = useState<string>('mi');
  const [rawValue, setRawValue] = useState<string>('10');

  const category = useMemo(
    () => UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0],
    [categoryId]
  );

  const handleCategoryChange = (nextCatId: string) => {
    const nextCat = UNIT_CATEGORIES.find((c) => c.id === nextCatId);
    if (!nextCat) return;
    setCategoryId(nextCatId);
    setFromUnitId(nextCat.units[0]?.id ?? '');
    setToUnitId(nextCat.units[Math.min(1, nextCat.units.length - 1)]?.id ?? '');
  };

  const handleSwap = () => {
    setFromUnitId(toUnitId);
    setToUnitId(fromUnitId);
  };

  const numericValue = Number(rawValue);
  const converted = useMemo(() => {
    if (!rawValue.trim() || !Number.isFinite(numericValue)) return null;
    return convertUnit(numericValue, category.id, fromUnitId, toUnitId);
  }, [rawValue, numericValue, category.id, fromUnitId, toUnitId]);

  const unitFactorNote = useMemo(() => {
    const one = convertUnit(1, category.id, fromUnitId, toUnitId);
    const fromSym = category.units.find((u) => u.id === fromUnitId)?.symbol ?? '';
    const toSym = category.units.find((u) => u.id === toUnitId)?.symbol ?? '';
    if (one === null) return '';
    return `1 ${fromSym} = ${formatConvertedValue(one)} ${toSym}`;
  }, [category, fromUnitId, toUnitId]);

  const allEquivalents = useMemo(() => {
    if (!rawValue.trim() || !Number.isFinite(numericValue)) return [];
    return category.units.map((u) => {
      const val = convertUnit(numericValue, category.id, fromUnitId, u.id);
      return {
        ...u,
        formatted: val !== null ? formatConvertedValue(val) : '—',
      };
    });
  }, [rawValue, numericValue, category, fromUnitId]);

  return (
    <section
      aria-label="Unit Converter"
      className="bg-[#0B111C] border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Category Selector */}
      <div className="flex flex-wrap gap-1.5 pb-3 border-b border-slate-800/80">
        {UNIT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category.id === cat.id
                ? 'bg-sky-500 text-slate-950 font-semibold border-sky-400'
                : 'bg-[#0E1624] text-slate-300 border-slate-800 hover:text-sky-300'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Bidirectional Converter Stage */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
        {/* From Card */}
        <div className="bg-[#060A11] border border-slate-800/90 rounded-2xl p-4 flex flex-col gap-3">
          <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            From
          </label>
          <select
            value={fromUnitId}
            onChange={(e) => setFromUnitId(e.target.value)}
            className="bg-[#0C1320] border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer"
          >
            {category.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
          <input
            type="number"
            step="any"
            value={rawValue}
            onChange={(e) => setRawValue(e.target.value)}
            aria-label="Source unit value"
            className="bg-transparent font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-50 focus:outline-none border-b border-slate-800 pb-1 focus:border-sky-400"
          />
        </div>

        {/* Swap Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap units"
            className="p-3 rounded-xl bg-[#0E1624] border border-slate-800 text-sky-400 hover:bg-sky-500/15 hover:border-sky-500/40 transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* To Card */}
        <div className="bg-[#060A11] border border-slate-800/90 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Converted Result
            </label>
            {converted !== null && onSendToCalculator && (
              <button
                type="button"
                onClick={() => onSendToCalculator(formatConvertedValue(converted))}
                className="text-[11px] font-mono text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                Use in Calc
              </button>
            )}
          </div>
          <select
            value={toUnitId}
            onChange={(e) => setToUnitId(e.target.value)}
            className="bg-[#0C1320] border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer"
          >
            {category.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
          <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-sky-300 break-all pt-1">
            {converted !== null ? formatConvertedValue(converted) : '—'}
          </div>
        </div>
      </div>

      {unitFactorNote && (
        <div className="text-xs font-mono text-slate-400 px-1">
          Reference ratio: <span className="text-slate-200">{unitFactorNote}</span>
        </div>
      )}

      {/* Full Category Comparison Grid */}
      <div className="bg-[#060A11] border border-slate-800/80 rounded-xl p-3.5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2.5">
          All {category.label} Equivalents
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {allEquivalents.map((item) => (
            <div
              key={item.id}
              className={`px-3 py-2 rounded-lg border ${
                item.id === toUnitId
                  ? 'bg-sky-500/10 border-sky-500/40'
                  : 'bg-[#0C1320] border-slate-800/80'
              }`}
            >
              <div className="text-[11px] text-slate-400 truncate">{item.label}</div>
              <div className="font-mono tabular-nums text-sm font-medium text-slate-100 mt-0.5 truncate">
                {item.formatted}{' '}
                <span className="text-xs text-sky-400/90">{item.symbol}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
