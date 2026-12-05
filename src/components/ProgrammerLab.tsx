import { useState } from 'react';
import { Delete } from 'lucide-react';
import {
  BitWidth,
  BitwiseOp,
  NumberBase,
  applyBitwiseOp,
  clampToWidth,
  formatInBase,
  parseInBase,
  toUnsigned,
  toggleBitAt,
} from '../utils/programmerEngine';

const HEX_DIGITS = new Set(['A', 'B', 'C', 'D', 'E', 'F']);
const DEC_DIGITS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
const OCT_DIGITS = new Set(['0', '1', '2', '3', '4', '5', '6', '7']);
const BIN_DIGITS = new Set(['0', '1']);

export function ProgrammerLab() {
  const [value, setValue] = useState<bigint>(255n);
  const [rawInput, setRawInput] = useState<string>('255');
  const [base, setBase] = useState<NumberBase>('DEC');
  const [width, setWidth] = useState<BitWidth>(32);
  const [signed, setSigned] = useState<boolean>(true);
  const [pendingValue, setPendingValue] = useState<bigint | null>(null);
  const [pendingOp, setPendingOp] = useState<BitwiseOp | null>(null);
  const [waitingOperand, setWaitingOperand] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const syncDisplayFromBigInt = (nextVal: bigint, targetBase: NumberBase, w: BitWidth, s: boolean) => {
    const clamped = clampToWidth(nextVal, w, s);
    setValue(clamped);
    setRawInput(formatInBase(clamped, targetBase, w, s).replace(/\s+/g, ''));
  };

  const handleSelectBase = (nextBase: NumberBase) => {
    setBase(nextBase);
    setRawInput(formatInBase(value, nextBase, width, signed).replace(/\s+/g, ''));
  };

  const handleSelectWidth = (nextWidth: BitWidth) => {
    setWidth(nextWidth);
    syncDisplayFromBigInt(value, base, nextWidth, signed);
  };

  const handleToggleSigned = () => {
    const nextSigned = !signed;
    setSigned(nextSigned);
    syncDisplayFromBigInt(value, base, width, nextSigned);
  };

  const isDigitAllowed = (digit: string): boolean => {
    if (base === 'HEX') return DEC_DIGITS.has(digit) || HEX_DIGITS.has(digit);
    if (base === 'DEC') return DEC_DIGITS.has(digit);
    if (base === 'OCT') return OCT_DIGITS.has(digit);
    return BIN_DIGITS.has(digit);
  };

  const handleDigit = (digit: string) => {
    if (!isDigitAllowed(digit)) return;
    setErrorMsg(null);

    const nextRaw =
      waitingOperand || rawInput === '0' ? digit : `${rawInput}${digit}`;
    const parsed = parseInBase(nextRaw, base, width, signed);
    if (parsed !== null) {
      setValue(parsed);
      setRawInput(nextRaw);
      setWaitingOperand(false);
    }
  };

  const handleBackspace = () => {
    setErrorMsg(null);
    if (waitingOperand) return;
    const stripped = rawInput.replace(/\s+/g, '');
    const nextRaw = stripped.length <= 1 || (stripped.length === 2 && stripped.startsWith('-'))
      ? '0'
      : stripped.slice(0, -1);
    const parsed = parseInBase(nextRaw, base, width, signed);
    if (parsed !== null) {
      setValue(parsed);
      setRawInput(nextRaw);
    }
  };

  const handleClear = () => {
    setValue(0n);
    setRawInput('0');
    setPendingValue(null);
    setPendingOp(null);
    setWaitingOperand(false);
    setErrorMsg(null);
  };

  const handleNot = () => {
    setErrorMsg(null);
    const nextVal = clampToWidth(~toUnsigned(value, width), width, signed);
    syncDisplayFromBigInt(nextVal, base, width, signed);
  };

  const handleNegate = () => {
    setErrorMsg(null);
    const nextVal = clampToWidth(-value, width, signed);
    syncDisplayFromBigInt(nextVal, base, width, signed);
  };

  const handleOperator = (op: BitwiseOp) => {
    setErrorMsg(null);
    if (pendingValue !== null && pendingOp !== null && !waitingOperand) {
      const res = applyBitwiseOp(pendingValue, value, pendingOp, width, signed);
      if (res.error || res.value === undefined) {
        setErrorMsg(res.error ?? 'Error');
        return;
      }
      syncDisplayFromBigInt(res.value, base, width, signed);
      setPendingValue(res.value);
    } else {
      setPendingValue(value);
    }
    setPendingOp(op);
    setWaitingOperand(true);
  };

  const handleEquals = () => {
    if (pendingValue === null || pendingOp === null) return;
    const res = applyBitwiseOp(pendingValue, value, pendingOp, width, signed);
    if (res.error || res.value === undefined) {
      setErrorMsg(res.error ?? 'Error');
      return;
    }
    syncDisplayFromBigInt(res.value, base, width, signed);
    setPendingValue(null);
    setPendingOp(null);
    setWaitingOperand(true);
  };

  const unsignedBits = toUnsigned(value, width);
  const bitIndices = Array.from({ length: width }, (_, i) => width - 1 - i);

  const btnBase =
    'flex items-center justify-center rounded-xl min-h-[44px] text-sm font-mono font-medium transition-colors select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400';

  return (
    <section
      aria-label="Programmer Calculator"
      className="bg-[#0B111C] border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Width & Sign Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5">
          {([64, 32, 16, 8] as BitWidth[]).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => handleSelectWidth(w)}
              className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-lg border transition-colors cursor-pointer ${
                width === w
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                  : 'text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {w === 64 ? 'QWORD 64' : w === 32 ? 'DWORD 32' : w === 16 ? 'WORD 16' : 'BYTE 8'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleToggleSigned}
          className="px-3 py-1 text-[11px] font-mono text-sky-300 bg-[#0E1624] border border-slate-800 rounded-lg hover:bg-slate-800 cursor-pointer"
        >
          {signed ? 'SIGNED (2s Comp)' : 'UNSIGNED'}
        </button>
      </div>

      {/* Synchronized Radix Displays */}
      <div className="bg-[#060A11] border border-slate-800/90 rounded-2xl p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs font-mono min-h-[20px]">
          <span className="text-amber-400">{errorMsg ?? ''}</span>
          <span className="text-sky-400/90">
            {pendingOp ? `${formatInBase(pendingValue ?? 0n, base, width, signed)} ${pendingOp}` : ''}
          </span>
        </div>

        {(['HEX', 'DEC', 'OCT', 'BIN'] as NumberBase[]).map((rowBase) => {
          const isSelected = base === rowBase;
          return (
            <button
              key={rowBase}
              type="button"
              onClick={() => handleSelectBase(rowBase)}
              className={`w-full flex items-baseline justify-between gap-4 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-sky-500/10 border-sky-500/40'
                  : 'border-transparent hover:bg-slate-800/40'
              }`}
            >
              <span
                className={`font-mono text-xs font-semibold shrink-0 w-10 ${
                  isSelected ? 'text-sky-300' : 'text-slate-400'
                }`}
              >
                {rowBase}
              </span>
              <span
                className={`font-mono tabular-nums text-right break-all ${
                  isSelected
                    ? 'text-lg sm:text-xl font-semibold text-slate-50'
                    : 'text-sm text-slate-300'
                }`}
              >
                {formatInBase(value, rowBase, width, signed)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Bit Register Grid */}
      <div className="bg-[#060A11] border border-slate-800/80 rounded-xl p-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
          <span>Interactive Bit Register ({width - 1}..0)</span>
          <span>Click any bit to toggle</span>
        </div>
        <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
          {bitIndices.map((bitIndex) => {
            const isSet = ((unsignedBits >> BigInt(bitIndex)) & 1n) === 1n;
            return (
              <button
                key={bitIndex}
                type="button"
                onClick={() => syncDisplayFromBigInt(toggleBitAt(value, bitIndex, width, signed), base, width, signed)}
                title={`Bit ${bitIndex}`}
                className={`py-1 rounded text-[11px] font-mono tabular-nums border transition-colors cursor-pointer ${
                  isSet
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/50 font-semibold'
                    : 'bg-[#0C1320] text-slate-500 border-slate-800/80 hover:text-slate-300'
                }`}
              >
                {isSet ? '1' : '0'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bitwise & Hex Keypad */}
      <div className="grid grid-cols-6 gap-2">
        {/* Bitwise row */}
        {(['AND', 'OR', 'XOR', 'NAND', 'NOR', 'LSH'] as BitwiseOp[]).map((op) => (
          <button
            key={op}
            type="button"
            onClick={() => handleOperator(op)}
            className={`${btnBase} text-xs ${
              pendingOp === op && waitingOperand
                ? 'bg-sky-500/25 text-sky-300 border border-sky-400/60'
                : 'bg-[#0E1624] text-sky-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            {op}
          </button>
        ))}

        {/* Hex A-F & Utility */}
        {['A', 'B', '7', '8', '9'].map((d) => {
          const allowed = isDigitAllowed(d);
          return (
            <button
              key={d}
              type="button"
              disabled={!allowed}
              onClick={() => handleDigit(d)}
              className={`${btnBase} bg-[#131C2B] text-slate-100 border border-slate-800 hover:bg-[#192538] disabled:opacity-25 disabled:pointer-events-none`}
            >
              {d}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => handleOperator('RSH')}
          className={`${btnBase} text-xs bg-[#0E1624] text-sky-300 border border-slate-800 hover:bg-slate-800`}
        >
          RSH
        </button>

        {['C', 'D', '4', '5', '6'].map((d) => {
          const allowed = isDigitAllowed(d);
          return (
            <button
              key={d}
              type="button"
              disabled={!allowed}
              onClick={() => handleDigit(d)}
              className={`${btnBase} bg-[#131C2B] text-slate-100 border border-slate-800 hover:bg-[#192538] disabled:opacity-25 disabled:pointer-events-none`}
            >
              {d}
            </button>
          );
        })}
        <button
          type="button"
          onClick={handleNot}
          className={`${btnBase} text-xs bg-[#0E1624] text-sky-300 border border-slate-800 hover:bg-slate-800`}
        >
          NOT
        </button>

        {['E', 'F', '1', '2', '3'].map((d) => {
          const allowed = isDigitAllowed(d);
          return (
            <button
              key={d}
              type="button"
              disabled={!allowed}
              onClick={() => handleDigit(d)}
              className={`${btnBase} bg-[#131C2B] text-slate-100 border border-slate-800 hover:bg-[#192538] disabled:opacity-25 disabled:pointer-events-none`}
            >
              {d}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => handleOperator('MOD')}
          className={`${btnBase} text-xs bg-[#0E1624] text-sky-300 border border-slate-800 hover:bg-slate-800`}
        >
          MOD
        </button>

        {/* Arithmetic & Bottom Row */}
        <button
          type="button"
          onClick={handleClear}
          className={`${btnBase} bg-[#0E1624] text-sky-300 border border-slate-800 hover:bg-slate-800`}
        >
          AC
        </button>
        <button
          type="button"
          onClick={handleNegate}
          className={`${btnBase} bg-[#0E1624] text-slate-300 border border-slate-800 hover:bg-slate-800`}
        >
          +/−
        </button>
        <button
          type="button"
          onClick={() => handleDigit('0')}
          className={`${btnBase} bg-[#131C2B] text-slate-100 border border-slate-800 hover:bg-[#192538]`}
        >
          0
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Backspace"
          className={`${btnBase} bg-[#0E1624] text-slate-300 border border-slate-800 hover:bg-slate-800`}
        >
          <Delete className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleOperator('ADD')}
          className={`${btnBase} bg-[#101C2E] text-sky-400 border border-sky-900/50 hover:bg-sky-500/15`}
        >
          +
        </button>
        <button
          type="button"
          onClick={handleEquals}
          className={`${btnBase} bg-sky-500 text-slate-950 font-semibold border border-sky-400 hover:bg-sky-400`}
        >
          =
        </button>
      </div>
    </section>
  );
}
