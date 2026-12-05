import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Delete,
  LineChart,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AngleUnit,
  NotationMode,
  evaluateExpression,
  formatScientificValue,
} from '../utils/scientificEngine';
import { HistoryEntry } from '../utils/calculatorEngine';

interface ScientificCalculatorProps {
  angleUnit: AngleUnit;
  onChangeAngleUnit: (unit: AngleUnit) => void;
  externalExpression: string | null;
  onConsumeExternalExpression: () => void;
  onCommitHistory: (entry: HistoryEntry) => void;
  onPlotExpression: (expr: string) => void;
  onAskAi: (expression: string, result: string) => void;
}

export function ScientificCalculator({
  angleUnit,
  onChangeAngleUnit,
  externalExpression,
  onConsumeExternalExpression,
  onCommitHistory,
  onPlotExpression,
  onAskAi,
}: ScientificCalculatorProps) {
  const [expression, setExpression] = useState<string>('');
  const [lastAnswer, setLastAnswer] = useState<number>(0);
  const [committedExpr, setCommittedExpr] = useState<string>('');
  const [committedResult, setCommittedResult] = useState<string>('0');
  const [committedFraction, setCommittedFraction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondMode, setSecondMode] = useState<boolean>(false);
  const [notation, setNotation] = useState<NotationMode>('AUTO');
  const [memory, setMemory] = useState<number>(0);
  const [hasMemory, setHasMemory] = useState<boolean>(false);
  const [showVars, setShowVars] = useState<boolean>(false);
  const [variables, setVariables] = useState<Record<string, number>>({
    a: 1,
    b: 2,
    c: 0,
    x: 0,
  });
  const [copied, setCopied] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (externalExpression !== null) {
      setExpression(externalExpression);
      setErrorMsg(null);
      const res = evaluateExpression(
        externalExpression,
        { angleUnit, ans: lastAnswer, variables },
        notation
      );
      if (res.ok && res.formatted !== undefined && res.value !== undefined) {
        setCommittedExpr(externalExpression);
        setCommittedResult(res.formatted);
        setCommittedFraction(res.fraction ?? null);
        setLastAnswer(res.value);
      }
      onConsumeExternalExpression();
    }
  }, [externalExpression, angleUnit, lastAnswer, variables, notation, onConsumeExternalExpression]);

  const livePreview = useMemo(() => {
    const trimmed = expression.trim();
    if (!trimmed) return null;
    const res = evaluateExpression(trimmed, { angleUnit, ans: lastAnswer, variables }, notation);
    if (!res.ok || res.formatted === undefined) return null;
    return res;
  }, [expression, angleUnit, lastAnswer, variables, notation]);

  const insertText = useCallback((snippet: string) => {
    setErrorMsg(null);
    const el = inputRef.current;
    if (!el) {
      setExpression((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? expression.length;
    const end = el.selectionEnd ?? expression.length;
    setExpression((prev) => prev.slice(0, start) + snippet + prev.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  }, [expression.length]);

  const handleEvaluate = useCallback(() => {
    const target = expression.trim();
    if (!target) return;
    const res = evaluateExpression(target, { angleUnit, ans: lastAnswer, variables }, notation);
    if (!res.ok || res.value === undefined || res.formatted === undefined) {
      setErrorMsg(res.error ?? 'Invalid expression');
      return;
    }
    setErrorMsg(null);
    setCommittedExpr(target);
    setCommittedResult(res.formatted);
    setCommittedFraction(res.fraction ?? null);
    setLastAnswer(res.value);
    onCommitHistory({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression: target,
      result: res.formatted,
      numericResult: res.value,
      timestamp: Date.now(),
      mode: 'SCI',
    });
  }, [expression, angleUnit, lastAnswer, variables, notation, onCommitHistory]);

  const handleBackspace = useCallback(() => {
    setErrorMsg(null);
    const el = inputRef.current;
    if (!el) {
      setExpression((prev) => prev.slice(0, -1));
      return;
    }
    const start = el.selectionStart ?? expression.length;
    const end = el.selectionEnd ?? expression.length;
    if (start !== end) {
      setExpression((prev) => prev.slice(0, start) + prev.slice(end));
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start);
      });
    } else if (start > 0) {
      setExpression((prev) => prev.slice(0, start - 1) + prev.slice(start));
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start - 1, start - 1);
      });
    }
  }, [expression.length]);

  const handleClearAll = useCallback(() => {
    setExpression('');
    setCommittedExpr('');
    setCommittedResult('0');
    setCommittedFraction(null);
    setErrorMsg(null);
    inputRef.current?.focus();
  }, []);

  const currentNumericValue = useMemo(() => {
    if (livePreview?.value !== undefined) return livePreview.value;
    return lastAnswer;
  }, [livePreview, lastAnswer]);

  const handleMemoryOp = (op: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => {
    switch (op) {
      case 'MC':
        setMemory(0);
        setHasMemory(false);
        break;
      case 'MR':
        insertText(String(memory));
        break;
      case 'M+':
        setMemory((m) => m + currentNumericValue);
        setHasMemory(true);
        break;
      case 'M-':
        setMemory((m) => m - currentNumericValue);
        setHasMemory(true);
        break;
      case 'MS':
        setMemory(currentNumericValue);
        setHasMemory(true);
        break;
    }
  };

  const handleCopy = async () => {
    const textToCopy = livePreview?.formatted ?? committedResult;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const hasVariableX = /\bx\b/i.test(expression);

  const displayedMain = errorMsg
    ? errorMsg
    : livePreview?.formatted ?? committedResult;

  const sciBtnBase =
    'flex items-center justify-center rounded-xl min-h-[44px] sm:min-h-[48px] text-xs sm:text-sm font-medium transition-colors select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400';
  const sciFnBtn = `${sciBtnBase} bg-[#0E1624] text-slate-300 border border-slate-800/80 hover:bg-[#152134] hover:text-sky-300 hover:border-slate-700 active:scale-[0.97] font-mono`;
  const digitBtn = `${sciBtnBase} bg-[#131C2B] text-slate-100 border border-slate-800/80 hover:bg-[#192538] hover:border-slate-700 active:scale-[0.97] font-mono tabular-nums text-base sm:text-lg`;
  const opBtn = `${sciBtnBase} bg-[#101C2E] text-sky-400 border border-sky-900/50 hover:bg-sky-500/15 hover:text-sky-300 hover:border-sky-500/40 active:scale-[0.97] text-base font-semibold`;
  const eqBtn = `${sciBtnBase} bg-sky-500 text-slate-950 font-semibold border border-sky-400 hover:bg-sky-400 active:scale-[0.97] shadow-lg shadow-sky-500/20 text-lg`;

  return (
    <section
      aria-label="Scientific Calculator"
      className="bg-[#0B111C] border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Top Calibration & Memory Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5">
          {(['DEG', 'RAD', 'GRAD'] as AngleUnit[]).map((unit) => (
            <button
              key={unit}
              type="button"
              onClick={() => onChangeAngleUnit(unit)}
              className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                angleUnit === unit
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50'
                  : 'text-slate-400 border border-slate-800/80 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              {unit}
            </button>
          ))}

          <span className="text-slate-700 mx-0.5 select-none">·</span>

          {(['AUTO', 'SCI', 'ENG'] as NotationMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setNotation(mode)}
              className={`px-2 py-1 text-[11px] font-mono font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                notation === mode
                  ? 'bg-slate-800 text-sky-300 border border-slate-700'
                  : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {(['MC', 'MR', 'M+', 'M-', 'MS'] as const).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => handleMemoryOp(op)}
              disabled={(op === 'MC' || op === 'MR') && !hasMemory}
              className="px-2 py-1 text-[11px] font-mono text-slate-300 hover:text-sky-300 disabled:opacity-35 disabled:pointer-events-none bg-[#0E1624] border border-slate-800/80 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {op}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowVars((s) => !s)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono rounded-md border transition-colors cursor-pointer ml-1 ${
              showVars
                ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                : 'bg-[#0E1624] text-slate-300 border-slate-800/80 hover:text-sky-300'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
            <span>Vars</span>
          </button>
        </div>
      </div>

      {/* Collapsible User Variables Drawer */}
      {showVars && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-[#060A11] border border-slate-800/80 rounded-xl">
          {Object.entries(variables).map(([name, val]) => (
            <label key={name} className="flex items-center gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={() => insertText(name)}
                title={`Insert variable ${name}`}
                className="px-2 py-1 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 cursor-pointer shrink-0"
              >
                {name}
              </button>
              <span className="text-slate-500">=</span>
              <input
                type="number"
                step="any"
                value={val}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  setVariables((prev) => ({
                    ...prev,
                    [name]: Number.isFinite(num) ? num : 0,
                  }));
                }}
                className="w-full bg-[#0C1320] border border-slate-800 rounded px-2 py-1 text-slate-100 text-xs font-mono tabular-nums focus:outline-none focus:border-sky-400"
              />
            </label>
          ))}
        </div>
      )}

      {/* Display Bezel */}
      <div className="bg-[#060A11] border border-slate-800/90 rounded-2xl px-4 sm:px-5 py-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            {hasMemory && (
              <span>MEM = {formatScientificValue(memory, 'AUTO', 8)}</span>
            )}
            {hasMemory && <span className="text-slate-700">·</span>}
            <span>ANS = {formatScientificValue(lastAnswer, 'AUTO', 8)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-300 hover:text-sky-300 rounded-md hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span className="text-sky-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {hasVariableX && (
              <button
                type="button"
                onClick={() => onPlotExpression(expression)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 rounded-md transition-colors cursor-pointer"
              >
                <LineChart className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Plot f(x)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onAskAi(expression || committedExpr, displayedMain)}
              disabled={!expression.trim() && !committedExpr}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 disabled:pointer-events-none border border-sky-500/35 rounded-md transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Analyze with AI</span>
            </button>
          </div>
        </div>

        {/* Editable Expression Line */}
        <input
          ref={inputRef}
          type="text"
          value={expression}
          onChange={(e) => {
            setExpression(e.target.value);
            setErrorMsg(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === '=') {
              e.preventDefault();
              handleEvaluate();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              handleClearAll();
            }
          }}
          placeholder="Type expression e.g. 2*sin(45) + sqrt(16) or press keys..."
          aria-label="Mathematical expression input"
          className="w-full bg-transparent text-right font-mono tabular-nums text-base sm:text-lg text-sky-300 placeholder:text-slate-600 focus:outline-none py-1 border-b border-slate-800/60"
        />

        {/* Primary Output Readout */}
        <div className="flex items-baseline justify-between gap-4 pt-1">
          <div className="text-xs font-mono text-slate-400 truncate">
            {committedExpr && !livePreview && !errorMsg ? `${committedExpr} =` : ''}
            {livePreview?.fraction && !errorMsg && (
              <span className="text-sky-400/90">≈ {livePreview.fraction}</span>
            )}
            {!livePreview && committedFraction && !errorMsg && (
              <span className="text-sky-400/90"> ≈ {committedFraction}</span>
            )}
          </div>
          <output
            aria-live="polite"
            className={`font-mono tabular-nums font-semibold tracking-tight text-right break-all ${
              errorMsg
                ? 'text-base sm:text-lg text-amber-400'
                : 'text-2xl sm:text-4xl text-slate-50'
            }`}
          >
            {displayedMain}
          </output>
        </div>
      </div>

      {/* Scientific + Arithmetic Keypad (7 columns on desktop, 5 on compact mobile) */}
      <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
        {/* Row 1 */}
        <button
          type="button"
          onClick={() => setSecondMode((s) => !s)}
          className={`${sciBtnBase} font-mono font-semibold border ${
            secondMode
              ? 'bg-sky-500 text-slate-950 border-sky-400'
              : 'bg-[#0E1624] text-sky-300 border-sky-500/40 hover:bg-sky-500/15'
          }`}
        >
          2nd
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'asin(' : 'sin(')} className={sciFnBtn}>
          {secondMode ? 'sin⁻¹' : 'sin'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'acos(' : 'cos(')} className={sciFnBtn}>
          {secondMode ? 'cos⁻¹' : 'cos'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'atan(' : 'tan(')} className={sciFnBtn}>
          {secondMode ? 'tan⁻¹' : 'tan'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'asinh(' : 'sinh(')} className={sciFnBtn}>
          {secondMode ? 'sinh⁻¹' : 'sinh'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'acosh(' : 'cosh(')} className={`${sciFnBtn} hidden sm:flex`}>
          {secondMode ? 'cosh⁻¹' : 'cosh'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'atanh(' : 'tanh(')} className={`${sciFnBtn} hidden sm:flex`}>
          {secondMode ? 'tanh⁻¹' : 'tanh'}
        </button>

        {/* Row 2 */}
        <button type="button" onClick={() => insertText(secondMode ? '^3' : '^2')} className={sciFnBtn}>
          {secondMode ? 'x³' : 'x²'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'cbrt(' : 'sqrt(')} className={sciFnBtn}>
          {secondMode ? '∛x' : '√x'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'nthrt(' : '^')} className={sciFnBtn}>
          {secondMode ? 'ⁿ√x' : 'xʸ'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'exp(' : 'ln(')} className={sciFnBtn}>
          {secondMode ? 'eˣ' : 'ln'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? '10^' : 'log10(')} className={sciFnBtn}>
          {secondMode ? '10ˣ' : 'log₁₀'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? '2^' : 'log2(')} className={`${sciFnBtn} hidden sm:flex`}>
          {secondMode ? '2ˣ' : 'log₂'}
        </button>
        <button type="button" onClick={() => insertText(secondMode ? 'nCr(' : 'nPr(')} className={`${sciFnBtn} hidden sm:flex`}>
          {secondMode ? 'nCr' : 'nPr'}
        </button>

        {/* Row 3 */}
        <button type="button" onClick={() => insertText('pi')} className={sciFnBtn}>
          π
        </button>
        <button type="button" onClick={() => insertText('(')} className={sciFnBtn}>
          (
        </button>
        <button type="button" onClick={() => insertText(')')} className={sciFnBtn}>
          )
        </button>
        <button type="button" onClick={() => insertText('!')} className={sciFnBtn}>
          n!
        </button>
        <button
          type="button"
          onClick={handleClearAll}
          className={`${sciBtnBase} bg-[#0E1624] text-sky-300 border border-slate-800/80 hover:bg-slate-800 font-semibold`}
        >
          AC
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Backspace"
          className={`${sciFnBtn} hidden sm:flex`}
        >
          <Delete className="w-4 h-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => insertText('/')} className={`${opBtn} hidden sm:flex`}>
          ÷
        </button>

        {/* Row 4 */}
        <button type="button" onClick={() => insertText('e')} className={sciFnBtn}>
          e
        </button>
        <button type="button" onClick={() => insertText('abs(')} className={sciFnBtn}>
          |x|
        </button>
        <button type="button" onClick={() => insertText('7')} className={digitBtn}>
          7
        </button>
        <button type="button" onClick={() => insertText('8')} className={digitBtn}>
          8
        </button>
        <button type="button" onClick={() => insertText('9')} className={digitBtn}>
          9
        </button>
        <button type="button" onClick={() => insertText(' mod ')} className={`${sciFnBtn} hidden sm:flex`}>
          mod
        </button>
        <button type="button" onClick={() => insertText('*')} className={`${opBtn} hidden sm:flex`}>
          ×
        </button>

        {/* Row 5 */}
        <button type="button" onClick={() => insertText('phi')} className={sciFnBtn}>
          φ
        </button>
        <button type="button" onClick={() => insertText('%')} className={sciFnBtn}>
          %
        </button>
        <button type="button" onClick={() => insertText('4')} className={digitBtn}>
          4
        </button>
        <button type="button" onClick={() => insertText('5')} className={digitBtn}>
          5
        </button>
        <button type="button" onClick={() => insertText('6')} className={digitBtn}>
          6
        </button>
        <button type="button" onClick={() => insertText(',')} className={`${sciFnBtn} hidden sm:flex`}>
          ,
        </button>
        <button type="button" onClick={() => insertText('-')} className={`${opBtn} hidden sm:flex`}>
          −
        </button>

        {/* Row 6 */}
        <button type="button" onClick={() => insertText('Ans')} className={sciFnBtn}>
          Ans
        </button>
        <button type="button" onClick={() => insertText('x')} className={sciFnBtn}>
          x
        </button>
        <button type="button" onClick={() => insertText('1')} className={digitBtn}>
          1
        </button>
        <button type="button" onClick={() => insertText('2')} className={digitBtn}>
          2
        </button>
        <button type="button" onClick={() => insertText('3')} className={digitBtn}>
          3
        </button>
        <button type="button" onClick={() => insertText('e')} className={`${sciFnBtn} hidden sm:flex`}>
          EXP
        </button>
        <button type="button" onClick={() => insertText('+')} className={`${opBtn} hidden sm:flex`}>
          +
        </button>

        {/* Row 7 */}
        <button
          type="button"
          onClick={() => insertText('1/(')}
          className={`${sciFnBtn} hidden sm:flex`}
        >
          1/x
        </button>
        <button
          type="button"
          onClick={() => insertText(secondMode ? 'gcd(' : 'floor(')}
          className={`${sciFnBtn} hidden sm:flex`}
        >
          {secondMode ? 'gcd' : '⌊x⌋'}
        </button>
        <button type="button" onClick={() => insertText('0')} className={`${digitBtn} sm:col-span-2`}>
          0
        </button>
        <button type="button" onClick={() => insertText('.')} className={digitBtn}>
          .
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Backspace mobile"
          className={`${sciFnBtn} sm:hidden`}
        >
          <Delete className="w-4 h-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => insertText('/')} className={`${opBtn} sm:hidden`}>
          ÷
        </button>
        <button type="button" onClick={() => insertText('*')} className={`${opBtn} sm:hidden`}>
          ×
        </button>
        <button type="button" onClick={() => insertText('-')} className={`${opBtn} sm:hidden`}>
          −
        </button>
        <button type="button" onClick={() => insertText('+')} className={`${opBtn} sm:hidden`}>
          +
        </button>
        <button
          type="button"
          onClick={handleEvaluate}
          aria-label="Evaluate"
          className={`${eqBtn} col-span-2`}
        >
          =
        </button>
      </div>
    </section>
  );
}
