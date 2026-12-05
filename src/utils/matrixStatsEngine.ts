export type Matrix = number[][];

export function createMatrix(size: number, identity = false): Matrix {
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (__, c) => (identity && r === c ? 1 : 0))
  );
}

export function cloneMatrix(m: Matrix): Matrix {
  return m.map((row) => [...row]);
}

export function addMatrices(a: Matrix, b: Matrix): Matrix {
  return a.map((row, r) => row.map((val, c) => val + b[r][c]));
}

export function subMatrices(a: Matrix, b: Matrix): Matrix {
  return a.map((row, r) => row.map((val, c) => val - b[r][c]));
}

export function mulMatrices(a: Matrix, b: Matrix): Matrix {
  const n = a.length;
  const out = createMatrix(n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += a[r][k] * b[k][c];
      }
      out[r][c] = Math.abs(sum) < 1e-12 ? 0 : sum;
    }
  }
  return out;
}

export function transposeMatrix(a: Matrix): Matrix {
  const n = a.length;
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (__, c) => a[c][r]));
}

export function matrixTrace(a: Matrix): number {
  return a.reduce((acc, row, i) => acc + row[i], 0);
}

export function determinant(m: Matrix): number {
  const n = m.length;
  const mat = cloneMatrix(m);
  let det = 1;

  for (let i = 0; i < n; i++) {
    let pivotRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(mat[r][i]) > Math.abs(mat[pivotRow][i])) {
        pivotRow = r;
      }
    }

    if (Math.abs(mat[pivotRow][i]) < 1e-12) {
      return 0;
    }

    if (pivotRow !== i) {
      [mat[i], mat[pivotRow]] = [mat[pivotRow], mat[i]];
      det = -det;
    }

    const pivot = mat[i][i];
    det *= pivot;

    for (let r = i + 1; r < n; r++) {
      const factor = mat[r][i] / pivot;
      for (let c = i; c < n; c++) {
        mat[r][c] -= factor * mat[i][c];
      }
    }
  }

  return Math.abs(det) < 1e-12 ? 0 : Number(det.toPrecision(12));
}

export function inverseMatrix(m: Matrix): { matrix?: Matrix; error?: string } {
  const n = m.length;
  const aug = m.map((row, r) => [
    ...row,
    ...Array.from({ length: n }, (__, c) => (r === c ? 1 : 0)),
  ]);

  for (let i = 0; i < n; i++) {
    let pivotRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(aug[r][i]) > Math.abs(aug[pivotRow][i])) {
        pivotRow = r;
      }
    }

    if (Math.abs(aug[pivotRow][i]) < 1e-12) {
      return { error: 'Matrix is singular (determinant = 0)' };
    }

    if (pivotRow !== i) {
      [aug[i], aug[pivotRow]] = [aug[pivotRow], aug[i]];
    }

    const pivot = aug[i][i];
    for (let c = 0; c < 2 * n; c++) {
      aug[i][c] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const factor = aug[r][i];
      for (let c = 0; c < 2 * n; c++) {
        aug[r][c] -= factor * aug[i][c];
      }
    }
  }

  const inv = aug.map((row) =>
    row.slice(n).map((v) => (Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(10))))
  );
  return { matrix: inv };
}

export function rrefMatrix(m: Matrix): Matrix {
  const rows = m.length;
  const cols = m[0]?.length ?? 0;
  const mat = cloneMatrix(m);
  let lead = 0;

  for (let r = 0; r < rows; r++) {
    if (lead >= cols) break;
    let i = r;
    while (Math.abs(mat[i][lead]) < 1e-12) {
      i++;
      if (i === rows) {
        i = r;
        lead++;
        if (lead === cols) return mat;
      }
    }

    [mat[i], mat[r]] = [mat[r], mat[i]];
    const div = mat[r][lead];
    for (let j = 0; j < cols; j++) {
      mat[r][j] /= div;
    }

    for (let k = 0; k < rows; k++) {
      if (k !== r) {
        const factor = mat[k][lead];
        for (let j = 0; j < cols; j++) {
          mat[k][j] -= factor * mat[r][j];
        }
      }
    }
    lead++;
  }

  return mat.map((row) => row.map((v) => (Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(10)))));
}

export function solveLinearSystem(a: Matrix, b: number[]): { solution?: number[]; error?: string } {
  const invResult = inverseMatrix(a);
  if (invResult.error || !invResult.matrix) {
    return { error: 'System has no unique solution (singular matrix)' };
  }
  const solution = invResult.matrix.map((row) => {
    const val = row.reduce((sum, coeff, idx) => sum + coeff * (b[idx] ?? 0), 0);
    return Math.abs(val) < 1e-12 ? 0 : Number(val.toPrecision(10));
  });
  return { solution };
}

export interface PolynomialSolution {
  roots: string[];
  discriminant?: number;
  vertex?: string;
}

function fmtRoot(num: number): string {
  const clean = Math.abs(num) < 1e-12 ? 0 : Number(num.toPrecision(8));
  return String(clean);
}

export function solveQuadratic(a: number, b: number, c: number): PolynomialSolution {
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) {
      return { roots: [Math.abs(c) < 1e-12 ? 'Infinite solutions (0 = 0)' : 'No solution'] };
    }
    return { roots: [`x = ${fmtRoot(-c / b)}`] };
  }

  const disc = b * b - 4 * a * c;
  const vx = -b / (2 * a);
  const vy = a * vx * vx + b * vx + c;
  const vertex = `(${fmtRoot(vx)}, ${fmtRoot(vy)})`;

  if (disc > 1e-12) {
    const sqrtD = Math.sqrt(disc);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    return {
      roots: [`x₁ = ${fmtRoot(x1)}`, `x₂ = ${fmtRoot(x2)}`],
      discriminant: Number(disc.toPrecision(10)),
      vertex,
    };
  }
  if (Math.abs(disc) <= 1e-12) {
    return {
      roots: [`x = ${fmtRoot(vx)} (double root)`],
      discriminant: 0,
      vertex,
    };
  }
  const imag = Math.sqrt(-disc) / (2 * Math.abs(a));
  return {
    roots: [
      `x₁ = ${fmtRoot(vx)} + ${fmtRoot(imag)}i`,
      `x₂ = ${fmtRoot(vx)} - ${fmtRoot(imag)}i`,
    ],
    discriminant: Number(disc.toPrecision(10)),
    vertex,
  };
}

export function solveCubic(a: number, b: number, c: number, d: number): PolynomialSolution {
  if (Math.abs(a) < 1e-12) {
    return solveQuadratic(b, c, d);
  }
  const p = (3 * a * c - b * b) / (3 * a * a);
  const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
  const offset = -b / (3 * a);
  const disc = (q * q) / 4 + (p * p * p) / 27;

  if (disc > 1e-12) {
    const sqrtD = Math.sqrt(disc);
    const u = Math.cbrt(-q / 2 + sqrtD);
    const v = Math.cbrt(-q / 2 - sqrtD);
    const x1 = u + v + offset;
    const realPart = -(u + v) / 2 + offset;
    const imagPart = (Math.sqrt(3) / 2) * Math.abs(u - v);
    return {
      roots: [
        `x₁ = ${fmtRoot(x1)}`,
        `x₂ = ${fmtRoot(realPart)} + ${fmtRoot(imagPart)}i`,
        `x₃ = ${fmtRoot(realPart)} - ${fmtRoot(imagPart)}i`,
      ],
    };
  }

  if (Math.abs(disc) <= 1e-12) {
    if (Math.abs(q) < 1e-12) {
      return { roots: [`x = ${fmtRoot(offset)} (triple root)`] };
    }
    const u = Math.cbrt(-q / 2);
    return {
      roots: [
        `x₁ = ${fmtRoot(2 * u + offset)}`,
        `x₂ = ${fmtRoot(-u + offset)} (double root)`,
      ],
    };
  }

  const r = Math.sqrt((-p * p * p) / 27);
  const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))));
  const m = 2 * Math.cbrt(r);
  const x1 = m * Math.cos(phi / 3) + offset;
  const x2 = m * Math.cos((phi + 2 * Math.PI) / 3) + offset;
  const x3 = m * Math.cos((phi + 4 * Math.PI) / 3) + offset;
  return {
    roots: [`x₁ = ${fmtRoot(x1)}`, `x₂ = ${fmtRoot(x2)}`, `x₃ = ${fmtRoot(x3)}`],
  };
}

export interface StatsSummary {
  count: number;
  sum: number;
  sumSq: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  popVariance: number;
  sampleVariance: number;
  popStdDev: number;
  sampleStdDev: number;
}

function medianSorted(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function computeStatistics(rawInput: string): { stats?: StatsSummary; values?: number[]; error?: string } {
  const parts = rawInput
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return { error: 'Enter numeric values separated by commas or spaces' };
  }

  const values: number[] = [];
  for (const part of parts) {
    const n = Number(part);
    if (!Number.isFinite(n)) {
      return { error: `Invalid number "${part}"` };
    }
    values.push(n);
  }

  const sorted = [...values].sort((a, b) => a - b);
  const count = values.length;
  const sum = values.reduce((acc, v) => acc + v, 0);
  const sumSq = values.reduce((acc, v) => acc + v * v, 0);
  const mean = sum / count;
  const median = medianSorted(sorted);
  const min = sorted[0];
  const max = sorted[count - 1];
  const range = max - min;

  const half = Math.floor(count / 2);
  const lowerHalf = sorted.slice(0, half);
  const upperHalf = sorted.slice(count % 2 === 0 ? half : half + 1);
  const q1 = lowerHalf.length > 0 ? medianSorted(lowerHalf) : min;
  const q3 = upperHalf.length > 0 ? medianSorted(upperHalf) : max;
  const iqr = q3 - q1;

  const sqDiffs = values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0);
  const popVariance = sqDiffs / count;
  const sampleVariance = count > 1 ? sqDiffs / (count - 1) : 0;

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of values) {
    const f = (freq.get(v) ?? 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes =
    maxFreq > 1
      ? Array.from(freq.entries())
          .filter(([, f]) => f === maxFreq)
          .map(([v]) => v)
          .sort((a, b) => a - b)
      : [];

  return {
    values,
    stats: {
      count,
      sum,
      sumSq,
      mean,
      median,
      modes,
      min,
      max,
      range,
      q1,
      q3,
      iqr,
      popVariance,
      sampleVariance,
      popStdDev: Math.sqrt(popVariance),
      sampleStdDev: Math.sqrt(sampleVariance),
    },
  };
}
