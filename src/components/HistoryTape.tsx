import { useMemo, useState } from 'react';
import { Trash2, RotateCcw, Search } from 'lucide-react';
import { HistoryEntry } from '../utils/calculatorEngine';

interface HistoryTapeProps {
  entries: HistoryEntry[];
  onRecall: (entry: HistoryEntry) => void;
  onClear: () => void;
}

function formatTime(timestamp: number): string {
  if (!Number.isFinite(timestamp)) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function HistoryTape({ entries, onRecall, onClear }: HistoryTapeProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.expression.toLowerCase().includes(q) ||
        e.result.toLowerCase().includes(q) ||
        (e.mode && e.mode.toLowerCase().includes(q))
    );
  }, [entries, query]);

  return (
    <aside
      aria-label="Calculation history"
      className="flex flex-col h-full bg-[#0C1320] border border-slate-800/80 rounded-2xl p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight">Calculation Tape</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {entries.length === 0
              ? 'Ready to record'
              : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} · Click to recall`}
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-sky-300 bg-[#080D14] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {entries.length > 0 && (
        <div className="relative mt-3">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tape..."
            aria-label="Filter calculation tape"
            className="w-full bg-[#060A11] border border-slate-800/90 rounded-xl pl-8 pr-3 py-1.5 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
          />
        </div>
      )}

      {entries.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 mb-3">
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-300">No calculations yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-[24ch] leading-relaxed">
            Evaluate expressions or AI solutions to save them here for instant recall.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          No matching entries for &ldquo;{query}&rdquo;
        </div>
      ) : (
        <ul className="flex-1 overflow-y-auto divide-y divide-slate-800/60 mt-2 -mx-1 px-1 max-h-[480px]">
          {filtered.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onRecall(entry)}
                className="w-full text-right py-3 px-2.5 my-0.5 rounded-xl hover:bg-sky-500/10 border border-transparent hover:border-sky-500/25 transition-colors group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                title="Recall this expression into calculator"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mb-1">
                  <span className="text-slate-500 group-hover:text-sky-400/80 transition-colors shrink-0">
                    {entry.mode ? `${entry.mode} · ` : ''}
                    {formatTime(entry.timestamp)}
                  </span>
                  <span className="truncate">{entry.expression} =</span>
                </div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-100 group-hover:text-sky-300 transition-colors truncate">
                  {entry.result}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
