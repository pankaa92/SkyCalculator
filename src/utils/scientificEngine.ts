export type AngleUnit = 'DEG' | 'RAD' | 'GRAD';
export type NotationMode = 'AUTO' | 'SCI' | 'ENG';

export interface EvalContext {
  angleUnit: AngleUnit;
  ans?: number;
  variables?: Record<string, number>;
}

export interface EvalResult {
  ok: boolean;
  value?: number;
  formatted?: string;
  fraction?: string | null;
  error?: string;
}

type TokenType =
  | 'number'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'factorial'
  | 'percent';

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  tau: Math.PI * 2,
  τ: Math.PI * 2,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  φ: (1 + Math.sqrt(5)) / 2,
};

function normalizeExpression(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/∛\(/g, 'cbrt(')
    .replace(/π/g, 'pi')
    .replace(/τ/g, 'tau')
    .replace(/φ/g, 'phi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
}

function tokenize(input: string): Token[] {
  const src = normalizeExpression(input);
  const tokens: Token[] = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      const start = i;
      let hasDot = ch === '.';
      i++;
      while (i < src.length && /[0-9.]/.test(src[i])) {
        if (src[i] === '.') {
          if (hasDot) break;
          hasDot = true;
        }
        i++;
      }
      // Scientific notation e.g. 1.5e-4 or 2E+8
      if (i < src.length && (src[i] === 'e' || src[i] === 'E')) {
        const next = src[i + 1];
        const next2 = src[i + 2];
        if (/[0-9]/.test(next ?? '') || ((next === '+' || next === '-') && /[0-9]/.test(next2 ?? ''))) {
          i++;
          if (src[i] === '+' || src[i] === '-') i++;
          while (i < src.length && /[0-9]/.test(src[i])) i++;
        }
      }
      const numStr = src.slice(start, i);
      if (numStr === '.') {
        throw new Error('Invalid decimal point');
      }
      tokens.push({ type: 'number', value: numStr, pos: start });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      i++;
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) {
        i++;
      }
      const word = src.slice(start, i);
      if (word.toLowerCase() === 'mod') {
        tokens.push({ type: 'op', value: 'mod', pos: start });
      } else {
        tokens.push({ type: 'ident', value: word, pos: start });
      }
      continue;
    }

    if (ch === '(' || ch === '[') {
      tokens.push({ type: 'lparen', value: '(', pos: i });
      i++;
      continue;
    }

    if (ch === ')' || ch === ']') {
      tokens.push({ type: 'rparen', value: ')', pos: i });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma', value: ',', pos: i });
      i++;
      continue;
    }

    if (ch === '!') {
      tokens.push({ type: 'factorial', value: '!', pos: i });
      i++;
      continue;
    }

    if (ch === '%') {
      tokens.push({ type: 'percent', value: '%', pos: i });
      i++;
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch, pos: i });
      i++;
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  return insertImplicitMultiplication(tokens);
}

const FUNCTION_NAMES = new Set([
  'sin',
  'cos',
  'tan',
  'csc',
  'sec',
  'cot',
  'asin',
  'acos',
  'atan',
  'arcsin',
  'arccos',
  'arctan',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'sqrt',
  'cbrt',
  'nthrt',
  'ln',
  'log',
  'log10',
  'log2',
  'exp',
  'abs',
  'floor',
  'ceil',
  'round',
  'sign',
  'fact',
  'ncr',
  'npr',
  'gcd',
  'lcm',
  'min',
  'max',
  'mean',
  'deg',
  'rad',
]);

function canEndValue(tok: Token): boolean {
  if (tok.type === 'number' || tok.type === 'rparen' || tok.type === 'factorial' || tok.type === 'percent') {
    return true;
  }
  if (tok.type === 'ident') {
    return !FUNCTION_NAMES.has(tok.value.toLowerCase());
  }
  return false;
}

function canStartValue(tok: Token): boolean {
  return tok.type === 'number' || tok.type === 'lparen' || tok.type === 'ident';
}

function insertImplicitMultiplication(tokens: Token[]): Token[] {
  const result: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const curr = tokens[i];
    if (result.length > 0) {
      const prev = result[result.length - 1];
      if (canEndValue(prev) && canStartValue(curr)) {
        result.push({ type: 'op', value: '*', pos: curr.pos });
      }
    }
    result.push(curr);
  }
  return result;
}

function toRadians(val: number, unit: AngleUnit): number {
  switch (unit) {
    case 'DEG':
      return (val * Math.PI) / 180;
    case 'GRAD':
      return (val * Math.PI) / 200;
    case 'RAD':
      return val;
  }
}

function fromRadians(rad: number, unit: AngleUnit): number {
  switch (unit) {
    case 'DEG':
      return (rad * 180) / Math.PI;
    case 'GRAD':
      return (rad * 200) / Math.PI;
    case 'RAD':
      return rad;
  }
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
    throw new Error('Factorial requires a non-negative integer');
  }
  if (n > 170) {
    throw new Error('Overflow');
  }
  let acc = 1;
  for (let i = 2; i <= n; i++) {
    acc *= i;
  }
  return acc;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function callMathFunction(name: string, args: number[], angleUnit: AngleUnit): number {
  const fn = name.toLowerCase();
  const requireArgs = (min: number, max = min) => {
    if (args.length < min || args.length > max) {
      throw new Error(`${name}() expects ${min === max ? min : `${min}–${max}`} argument(s)`);
    }
  };

  switch (fn) {
    case 'sin': {
      requireArgs(1);
      const rad = toRadians(args[0], angleUnit);
      const val = Math.sin(rad);
      return Math.abs(val) < 1e-14 ? 0 : val;
    }
    case 'cos': {
      requireArgs(1);
      const rad = toRadians(args[0], angleUnit);
      const val = Math.cos(rad);
      return Math.abs(val) < 1e-14 ? 0 : val;
    }
    case 'tan': {
      requireArgs(1);
      const rad = toRadians(args[0], angleUnit);
      const c = Math.cos(rad);
      if (Math.abs(c) < 1e-14) throw new Error('Undefined tan');
      const val = Math.tan(rad);
      return Math.abs(val) < 1e-14 ? 0 : val;
    }
    case 'csc': {
      requireArgs(1);
      const s = Math.sin(toRadians(args[0], angleUnit));
      if (Math.abs(s) < 1e-14) throw new Error('Undefined csc');
      return 1 / s;
    }
    case 'sec': {
      requireArgs(1);
      const c = Math.cos(toRadians(args[0], angleUnit));
      if (Math.abs(c) < 1e-14) throw new Error('Undefined sec');
      return 1 / c;
    }
    case 'cot': {
      requireArgs(1);
      const t = Math.tan(toRadians(args[0], angleUnit));
      if (Math.abs(t) < 1e-14) throw new Error('Undefined cot');
      return 1 / t;
    }
    case 'asin':
    case 'arcsin':
      requireArgs(1);
      if (args[0] < -1 || args[0] > 1) throw new Error('Domain error for asin');
      return fromRadians(Math.asin(args[0]), angleUnit);
    case 'acos':
    case 'arccos':
      requireArgs(1);
      if (args[0] < -1 || args[0] > 1) throw new Error('Domain error for acos');
      return fromRadians(Math.acos(args[0]), angleUnit);
    case 'atan':
    case 'arctan':
      requireArgs(1);
      return fromRadians(Math.atan(args[0]), angleUnit);
    case 'sinh':
      requireArgs(1);
      return Math.sinh(args[0]);
    case 'cosh':
      requireArgs(1);
      return Math.cosh(args[0]);
    case 'tanh':
      requireArgs(1);
      return Math.tanh(args[0]);
    case 'asinh':
      requireArgs(1);
      return Math.asinh(args[0]);
    case 'acosh':
      requireArgs(1);
      if (args[0] < 1) throw new Error('Domain error for acosh');
      return Math.acosh(args[0]);
    case 'atanh':
      requireArgs(1);
      if (args[0] <= -1 || args[0] >= 1) throw new Error('Domain error for atanh');
      return Math.atanh(args[0]);
    case 'sqrt':
      requireArgs(1);
      if (args[0] < 0) throw new Error('Negative square root');
      return Math.sqrt(args[0]);
    case 'cbrt':
      requireArgs(1);
      return Math.cbrt(args[0]);
    case 'nthrt': {
      requireArgs(2);
      const [n, x] = args;
      if (n === 0) throw new Error('Root degree cannot be 0');
      if (x < 0 && Math.abs(n % 2) !== 1) throw new Error('Even root of negative number');
      return x < 0 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n);
    }
    case 'ln':
      requireArgs(1);
      if (args[0] <= 0) throw new Error('Domain error for ln');
      return Math.log(args[0]);
    case 'log10':
      requireArgs(1);
      if (args[0] <= 0) throw new Error('Domain error for log10');
      return Math.log10(args[0]);
    case 'log2':
      requireArgs(1);
      if (args[0] <= 0) throw new Error('Domain error for log2');
      return Math.log2(args[0]);
    case 'log':
      requireArgs(1, 2);
      if (args.length === 1) {
        if (args[0] <= 0) throw new Error('Domain error for log');
        return Math.log10(args[0]);
      }
      if (args[0] <= 0 || args[0] === 1 || args[1] <= 0) {
        throw new Error('Domain error for log(base, x)');
      }
      return Math.log(args[1]) / Math.log(args[0]);
    case 'exp':
      requireArgs(1);
      return Math.exp(args[0]);
    case 'abs':
      requireArgs(1);
      return Math.abs(args[0]);
    case 'floor':
      requireArgs(1);
      return Math.floor(args[0]);
    case 'ceil':
      requireArgs(1);
      return Math.ceil(args[0]);
    case 'round':
      requireArgs(1);
      return Math.round(args[0]);
    case 'sign':
      requireArgs(1);
      return Math.sign(args[0]);
    case 'fact':
      requireArgs(1);
      return factorial(args[0]);
    case 'npr': {
      requireArgs(2);
      const [n, r] = args;
      if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
        throw new Error('nPr requires integers 0 ≤ r ≤ n');
      }
      let out = 1;
      for (let i = 0; i < r; i++) out *= n - i;
      return out;
    }
    case 'ncr': {
      requireArgs(2);
      const [n, r] = args;
      if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
        throw new Error('nCr requires integers 0 ≤ r ≤ n');
      }
      const k = Math.min(r, n - r);
      let out = 1;
      for (let i = 1; i <= k; i++) {
        out = (out * (n - k + i)) / i;
      }
      return Math.round(out);
    }
    case 'gcd':
      requireArgs(2);
      return gcd(args[0], args[1]);
    case 'lcm': {
      requireArgs(2);
      const g = gcd(args[0], args[1]);
      return g === 0 ? 0 : Math.abs(Math.round(args[0] * args[1])) / g;
    }
    case 'min':
      requireArgs(1, 50);
      return Math.min(...args);
    case 'max':
      requireArgs(1, 50);
      return Math.max(...args);
    case 'mean':
      requireArgs(1, 50);
      return args.reduce((sum, x) => sum + x, 0) / args.length;
    case 'deg':
      requireArgs(1);
      return (args[0] * 180) / Math.PI;
    case 'rad':
      requireArgs(1);
      return (args[0] * Math.PI) / 180;
    default:
      throw new Error(`Unknown function "${name}"`);
  }
}

class Parser {
  private pos = 0;
  private tokens: Token[];
  private ctx: EvalContext;

  constructor(tokens: Token[], ctx: EvalContext) {
    this.tokens = tokens;
    this.ctx = ctx;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  parse(): number {
    if (this.tokens.length === 0) {
      throw new Error('Empty expression');
    }
    const val = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new Error(`Unexpected token "${this.tokens[this.pos].value}"`);
    }
    if (!Number.isFinite(val)) {
      throw new Error('Result undefined or overflow');
    }
    return val;
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (this.peek()?.type === 'op' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value;
      const right = this.parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (
      this.peek()?.type === 'op' &&
      (this.peek()?.value === '*' || this.peek()?.value === '/' || this.peek()?.value === 'mod')
    ) {
      const op = this.consume().value;
      const right = this.parseUnary();
      if (op === '*') {
        left *= right;
      } else if (op === '/') {
        if (right === 0) throw new Error('Cannot divide by 0');
        left /= right;
      } else {
        if (right === 0) throw new Error('Cannot mod by 0');
        left %= right;
      }
    }
    return left;
  }

  private parseUnary(): number {
    if (this.peek()?.type === 'op' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value;
      const val = this.parseUnary();
      return op === '-' ? -val : val;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    if (this.peek()?.type === 'op' && this.peek()?.value === '^') {
      this.consume();
      const exponent = this.parseUnary();
      const res = Math.pow(base, exponent);
      if (Number.isNaN(res)) {
        throw new Error('Undefined power');
      }
      return res;
    }
    return base;
  }

  private parsePostfix(): number {
    let val = this.parsePrimary();
    while (this.peek()?.type === 'factorial' || this.peek()?.type === 'percent') {
      const tok = this.consume();
      if (tok.type === 'factorial') {
        val = factorial(val);
      } else {
        val /= 100;
      }
    }
    return val;
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) {
      throw new Error('Unexpected end of expression');
    }

    if (tok.type === 'number') {
      this.consume();
      const num = Number(tok.value);
      if (Number.isNaN(num)) throw new Error(`Invalid number "${tok.value}"`);
      return num;
    }

    if (tok.type === 'lparen') {
      this.consume();
      const inner = this.parseAddSub();
      if (this.peek()?.type !== 'rparen') {
        throw new Error('Missing closing parenthesis ")"');
      }
      this.consume();
      return inner;
    }

    if (tok.type === 'ident') {
      this.consume();
      const lower = tok.value.toLowerCase();

      if (this.peek()?.type === 'lparen') {
        this.consume(); // '('
        const args: number[] = [];
        if (this.peek()?.type !== 'rparen') {
          args.push(this.parseAddSub());
          while (this.peek()?.type === 'comma') {
            this.consume();
            args.push(this.parseAddSub());
          }
        }
        if (this.peek()?.type !== 'rparen') {
          throw new Error(`Missing ")" after ${tok.value}(...)`);
        }
        this.consume();
        return callMathFunction(tok.value, args, this.ctx.angleUnit);
      }

      if (lower === 'ans') {
        return this.ctx.ans ?? 0;
      }

      if (this.ctx.variables && Object.prototype.hasOwnProperty.call(this.ctx.variables, tok.value)) {
        return this.ctx.variables[tok.value];
      }
      if (this.ctx.variables && Object.prototype.hasOwnProperty.call(this.ctx.variables, lower)) {
        return this.ctx.variables[lower];
      }

      if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
        return CONSTANTS[lower];
      }

      throw new Error(`Unknown identifier "${tok.value}"`);
    }

    throw new Error(`Unexpected token "${tok.value}"`);
  }
}

export function formatScientificValue(
  value: number,
  notation: NotationMode = 'AUTO',
  precision = 12
): string {
  if (!Number.isFinite(value)) return 'Error';
  if (Object.is(value, -0) || Math.abs(value) < 1e-15) return '0';

  if (notation === 'SCI') {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }

  if (notation === 'ENG') {
    const exp = Math.floor(Math.log10(Math.abs(value)));
    const engExp = Math.floor(exp / 3) * 3;
    const mantissa = value / Math.pow(10, engExp);
    const cleanMantissa = Number(mantissa.toPrecision(7));
    return `${cleanMantissa}e${engExp >= 0 ? '+' : ''}${engExp}`;
  }

  const abs = Math.abs(value);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-8)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }

  const rounded = Number(value.toPrecision(precision));
  const raw = String(rounded);
  if (raw.includes('e')) return raw;

  const isNeg = raw.startsWith('-');
  const unsigned = isNeg ? raw.slice(1) : raw;
  const [intPart, decPart] = unsigned.split('.');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${groupedInt}${decPart !== undefined ? `.${decPart}` : ''}`;
}

export function toFractionString(value: number, maxDenominator = 1000): string | null {
  if (!Number.isFinite(value) || Number.isInteger(value)) return null;
  if (Math.abs(value) > 1e6 || Math.abs(value) < 1e-6) return null;

  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);
  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = x;

  for (let iter = 0; iter < 32; iter++) {
    const a = Math.floor(b);
    const auxH = h1;
    h1 = a * h1 + h2;
    h2 = auxH;
    const auxK = k1;
    k1 = a * k1 + k2;
    k2 = auxK;
    if (k1 > maxDenominator) {
      return null;
    }
    const approx = h1 / k1;
    if (Math.abs(x - approx) < 1e-10) {
      if (k1 === 1) return null;
      return `${sign < 0 ? '-' : ''}${h1}/${k1}`;
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return null;
}

export function evaluateExpression(expression: string, ctx: EvalContext, notation: NotationMode = 'AUTO'): EvalResult {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: false, error: 'Empty expression' };
  }
  try {
    const tokens = tokenize(trimmed);
    const parser = new Parser(tokens, ctx);
    const value = parser.parse();
    const cleaned = Math.abs(value) < 1e-14 ? 0 : Number(value.toPrecision(14));
    return {
      ok: true,
      value: cleaned,
      formatted: formatScientificValue(cleaned, notation),
      fraction: toFractionString(cleaned),
    };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}

export function compileFunctionOfX(
  expression: string,
  angleUnit: AngleUnit,
  extraVars?: Record<string, number>
): ((x: number) => number | null) {
  const tokens = tokenize(expression.trim());
  return (x: number): number | null => {
    try {
      const parser = new Parser(tokens, {
        angleUnit,
        variables: { ...extraVars, x },
      });
      const val = parser.parse();
      return Number.isFinite(val) ? val : null;
    } catch {
      return null;
    }
  };
}

export function numericalDerivative(
  fn: (x: number) => number | null,
  x: number
): number | null {
  const h = 1e-5 * Math.max(1, Math.abs(x));
  const y1 = fn(x + h);
  const y0 = fn(x - h);
  if (y1 === null || y0 === null) return null;
  const slope = (y1 - y0) / (2 * h);
  return Number.isFinite(slope) ? slope : null;
}

export function numericalIntegral(
  fn: (x: number) => number | null,
  a: number,
  b: number,
  steps = 200
): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return 0;
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  const fa = fn(a);
  const fb = fn(b);
  if (fa === null || fb === null) return null;

  let sum = fa + fb;
  for (let i = 1; i < n; i++) {
    const y = fn(a + i * h);
    if (y === null) return null;
    sum += (i % 2 === 0 ? 2 : 4) * y;
  }
  const area = (h / 3) * sum;
  return Number.isFinite(area) ? area : null;
}
