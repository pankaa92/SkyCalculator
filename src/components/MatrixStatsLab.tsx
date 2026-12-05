import { useMemo, useState } from 'react';
import {
  Matrix,
  addMatrices,
  computeStatistics,
  createMatrix,
  determinant,
  inverseMatrix,
  matrixTrace,
  mulMatrices,
  rrefMatrix,
  solveCubic,
  solveLinearSystem,
  solveQuadratic,
  subMatrices,
  transposeMatrix,
} from '../utils/matrixStatsEngine';

type LabSection = 'matrices' | 'equations' | 'statistics';

function formatCell(v: number): string {
  if (!Number.isFinite(v)) return 'NaN';
  const clean = Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(6));
  return String(clean);
}

export function MatrixStatsLab() {
  const [section, setSection] = useState<LabSection>('matrices');

  // Matrix State
  const [size, setSize] = useState<number>(3);
  const [matrixA, setMatrixA] = useState<Matrix>([
    [2, -1, 0],
    [-1, 2, -1],
    [0, -1, 2],
  ]);
  const [matrixB, setMatrixB] = useState<Matrix>([
    [1, 0, 2],
    [0, 3, -1],
    [2, 1, 1],
  ]);
  const [vectorB, setVectorB] = useState<number[]>([1, 0, 1]);
  const [matrixOp, setMatrixOp] = useState<
    'det' | 'inv' | 'trans' | 'rref' | 'add' | 'sub' | 'mul' | 'solve'
  >('inv');

  // Equation Solver State
  const [polyDegree, setPolyDegree] = useState<2 | 3>(2);
  const [polyCoeffs, setPolyCoeffs] = useState<{ a: number; b: number; c: number; d: number }>({
    a: 1,
    b: -5,
    c: 6,
    d: 0,
  });

  // Statistics State
  const [statsInput, setStatsInput] = useState<string>(
    '14.2, 15.8, 16.1, 14.9, 15.8, 17.4, 18.0, 15.2, 16.5, 15.8'
  );

  const handleSizeChange = (nextSize: number) => {
    setSize(nextSize);
    setMatrixA(createMatrix(nextSize, true));
    setMatrixB(createMatrix(nextSize, true));
    setVectorB(Array.from({ length: nextSize }, (_, i) => (i === 0 ? 1 : 0)));
  };

  const matrixResult = useMemo(() => {
    switch (matrixOp) {
      case 'det': {
        const d = determinant(matrixA);
        const tr = matrixTrace(matrixA);
        return { scalarLabel: `det(A) = ${formatCell(d)} · trace(A) = ${formatCell(tr)}` };
      }
      case 'inv': {
        const res = inverseMatrix(matrixA);
        return res.error ? { error: res.error } : { matrix: res.matrix };
      }
      case 'trans':
        return { matrix: transposeMatrix(matrixA) };
      case 'rref':
        return { matrix: rrefMatrix(matrixA) };
      case 'add':
        return { matrix: addMatrices(matrixA, matrixB) };
      case 'sub':
        return { matrix: subMatrices(matrixA, matrixB) };
      case 'mul':
        return { matrix: mulMatrices(matrixA, matrixB) };
      case 'solve': {
        const res = solveLinearSystem(matrixA, vectorB);
        return res.error ? { error: res.error } : { vector: res.solution };
      }
    }
  }, [matrixA, matrixB, vectorB, matrixOp]);

  const polyResult = useMemo(() => {
    return polyDegree === 2
      ? solveQuadratic(polyCoeffs.a, polyCoeffs.b, polyCoeffs.c)
      : solveCubic(polyCoeffs.a, polyCoeffs.b, polyCoeffs.c, polyCoeffs.d);
  }, [polyDegree, polyCoeffs]);

  const statsResult = useMemo(() => computeStatistics(statsInput), [statsInput]);

  const updateMatrixCell = (
    setter: React.Dispatch<React.SetStateAction<Matrix>>,
    r: number,
    c: number,
    raw: string
  ) => {
    const val = Number(raw);
    setter((prev) =>
      prev.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c ? (Number.isFinite(val) ? val : 0) : cell))
      )
    );
  };

  const needsMatrixB = matrixOp === 'add' || matrixOp === 'sub' || matrixOp === 'mul';
  const needsVectorB = matrixOp === 'solve';

  return (
    <section
      aria-label="Matrix, Equations & Statistics Lab"
      className="bg-[#0B111C] border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'matrices', label: 'Matrix Algebra' },
              { id: 'equations', label: 'Polynomial Solver' },
              { id: 'statistics', label: 'Statistics' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === tab.id
                  ? 'bg-sky-500 text-slate-950 font-semibold border-sky-400'
                  : 'bg-[#0E1624] text-slate-300 border-slate-800 hover:text-sky-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {section === 'matrices' && (
          <div className="flex items-center gap-1">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleSizeChange(n)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border cursor-pointer ${
                  size === n
                    ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                    : 'bg-[#0E1624] text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {n}×{n}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* MATRICES SECTION */}
      {section === 'matrices' && (
        <div className="flex flex-col gap-4">
          {/* Operation selector */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'inv', label: 'A⁻¹ Inverse' },
                { id: 'det', label: 'det(A)' },
                { id: 'trans', label: 'Aᵀ Transpose' },
                { id: 'rref', label: 'RREF(A)' },
                { id: 'solve', label: 'Solve Ax = b' },
                { id: 'add', label: 'A + B' },
                { id: 'sub', label: 'A − B' },
                { id: 'mul', label: 'A × B' },
              ] as const
            ).map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setMatrixOp(op.id)}
                className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                  matrixOp === op.id
                    ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                    : 'bg-[#0E1624] text-slate-300 border-slate-800 hover:text-sky-300'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          {/* Input Grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#060A11] border border-slate-800/80 rounded-xl p-3.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                Matrix A ({size}×{size})
              </div>
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
              >
                {matrixA.map((row, r) =>
                  row.map((val, c) => (
                    <input
                      key={`a-${r}-${c}`}
                      type="number"
                      step="any"
                      value={val}
                      onChange={(e) => updateMatrixCell(setMatrixA, r, c, e.target.value)}
                      aria-label={`Matrix A row ${r + 1} column ${c + 1}`}
                      className="w-full bg-[#0C1320] border border-slate-800 rounded-lg px-2 py-1.5 text-center font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                  ))
                )}
              </div>
            </div>

            {needsMatrixB && (
              <div className="bg-[#060A11] border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                  Matrix B ({size}×{size})
                </div>
                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
                >
                  {matrixB.map((row, r) =>
                    row.map((val, c) => (
                      <input
                        key={`b-${r}-${c}`}
                        type="number"
                        step="any"
                        value={val}
                        onChange={(e) => updateMatrixCell(setMatrixB, r, c, e.target.value)}
                        aria-label={`Matrix B row ${r + 1} column ${c + 1}`}
                        className="w-full bg-[#0C1320] border border-slate-800 rounded-lg px-2 py-1.5 text-center font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                      />
                    ))
                  )}
                </div>
              </div>
            )}

            {needsVectorB && (
              <div className="bg-[#060A11] border border-slate-800/80 rounded-xl p-3.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                  Vector b ({size}×1)
                </div>
                <div className="flex flex-col gap-1.5">
                  {vectorB.map((val, r) => (
                    <input
                      key={`vb-${r}`}
                      type="number"
                      step="any"
                      value={val}
                      onChange={(e) => {
                        const num = Number(e.target.value);
                        setVectorB((prev) =>
                          prev.map((v, idx) => (idx === r ? (Number.isFinite(num) ? num : 0) : v))
                        );
                      }}
                      aria-label={`Vector b row ${r + 1}`}
                      className="w-full bg-[#0C1320] border border-slate-800 rounded-lg px-3 py-1.5 text-center font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Output Panel */}
          <div className="bg-[#060A11] border border-slate-800/90 rounded-xl p-4">
            <div className="text-[11px] font-mono uppercase tracking-wider text-sky-400 mb-2">
              Computed Output
            </div>
            {'error' in matrixResult && matrixResult.error && (
              <p className="font-mono text-sm text-amber-400">{matrixResult.error}</p>
            )}
            {'scalarLabel' in matrixResult && matrixResult.scalarLabel && (
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-100">
                {matrixResult.scalarLabel}
              </p>
            )}
            {'vector' in matrixResult && matrixResult.vector && (
              <div className="flex flex-wrap gap-3 font-mono tabular-nums text-base text-slate-100">
                {matrixResult.vector.map((v, i) => (
                  <span key={i} className="bg-[#0C1320] border border-slate-800 rounded-lg px-3 py-1.5">
                    x<sub>{i + 1}</sub> = <strong className="text-sky-300">{formatCell(v)}</strong>
                  </span>
                ))}
              </div>
            )}
            {'matrix' in matrixResult && matrixResult.matrix && (
              <div
                className="grid gap-1.5 max-w-md"
                style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
              >
                {matrixResult.matrix.map((row, r) =>
                  row.map((val, c) => (
                    <div
                      key={`out-${r}-${c}`}
                      className="bg-[#0C1320] border border-slate-800 rounded-lg px-2 py-2 text-center font-mono tabular-nums text-sm text-sky-300"
                    >
                      {formatCell(val)}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* POLYNOMIAL SOLVER SECTION */}
      {section === 'equations' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPolyDegree(2)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg border cursor-pointer ${
                polyDegree === 2
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                  : 'bg-[#0E1624] text-slate-300 border-slate-800'
              }`}
            >
              Quadratic: ax² + bx + c = 0
            </button>
            <button
              type="button"
              onClick={() => setPolyDegree(3)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg border cursor-pointer ${
                polyDegree === 3
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                  : 'bg-[#0E1624] text-slate-300 border-slate-800'
              }`}
            >
              Cubic: ax³ + bx² + cx + d = 0
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#060A11] border border-slate-800/80 rounded-xl p-4">
            {(['a', 'b', 'c', ...(polyDegree === 3 ? ['d'] : [])] as Array<'a' | 'b' | 'c' | 'd'>).map(
              (coeff) => (
                <label key={coeff} className="flex flex-col gap-1">
                  <span className="text-xs font-mono text-slate-400">Coefficient {coeff}</span>
                  <input
                    type="number"
                    step="any"
                    value={polyCoeffs[coeff]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPolyCoeffs((prev) => ({
                        ...prev,
                        [coeff]: Number.isFinite(val) ? val : 0,
                      }));
                    }}
                    className="bg-[#0C1320] border border-slate-800 rounded-lg px-3 py-2 font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                  />
                </label>
              )
            )}
          </div>

          <div className="bg-[#060A11] border border-slate-800/90 rounded-xl p-4 flex flex-col gap-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-sky-400">
              Exact / Complex Roots
            </div>
            <div className="flex flex-col gap-1.5">
              {polyResult.roots.map((root, i) => (
                <div key={i} className="font-mono tabular-nums text-base sm:text-lg text-slate-100">
                  {root}
                </div>
              ))}
            </div>
            {(polyResult.discriminant !== undefined || polyResult.vertex) && (
              <div className="flex flex-wrap gap-4 pt-2 mt-1 border-t border-slate-800/80 text-xs font-mono text-slate-400">
                {polyResult.discriminant !== undefined && (
                  <span>Δ = {polyResult.discriminant}</span>
                )}
                {polyResult.vertex && <span>Vertex = {polyResult.vertex}</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STATISTICS SECTION */}
      {section === 'statistics' && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#060A11] border border-slate-800/80 rounded-xl p-3.5 flex flex-col gap-2">
            <label
              htmlFor="stats-dataset-input"
              className="text-[11px] font-mono uppercase tracking-wider text-slate-400"
            >
              Dataset (comma, space, or newline separated)
            </label>
            <textarea
              id="stats-dataset-input"
              rows={3}
              value={statsInput}
              onChange={(e) => setStatsInput(e.target.value)}
              className="w-full bg-[#0C1320] border border-slate-800 rounded-xl p-3 font-mono tabular-nums text-sm text-slate-100 focus:outline-none focus:border-sky-400 resize-y"
            />
          </div>

          {statsResult.error ? (
            <p className="font-mono text-sm text-amber-400 px-1">{statsResult.error}</p>
          ) : (
            statsResult.stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Count (n)', val: String(statsResult.stats.count) },
                  { label: 'Mean (μ)', val: formatCell(statsResult.stats.mean) },
                  { label: 'Median', val: formatCell(statsResult.stats.median) },
                  {
                    label: 'Mode',
                    val:
                      statsResult.stats.modes.length > 0
                        ? statsResult.stats.modes.map(formatCell).join(', ')
                        : 'None',
                  },
                  { label: 'Sample Std Dev (s)', val: formatCell(statsResult.stats.sampleStdDev) },
                  { label: 'Pop Std Dev (σ)', val: formatCell(statsResult.stats.popStdDev) },
                  { label: 'Variance (s²)', val: formatCell(statsResult.stats.sampleVariance) },
                  { label: 'Sum (Σx)', val: formatCell(statsResult.stats.sum) },
                  { label: 'Min', val: formatCell(statsResult.stats.min) },
                  { label: 'Max', val: formatCell(statsResult.stats.max) },
                  { label: 'Range', val: formatCell(statsResult.stats.range) },
                  {
                    label: 'Q1 / Q3 / IQR',
                    val: `${formatCell(statsResult.stats.q1)} / ${formatCell(statsResult.stats.q3)} / ${formatCell(statsResult.stats.iqr)}`,
                  },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="bg-[#060A11] border border-slate-800/80 rounded-xl p-3"
                  >
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      {metric.label}
                    </div>
                    <div className="font-mono tabular-nums text-base font-semibold text-sky-300 mt-1 truncate">
                      {metric.val}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}
