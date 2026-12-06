import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Check,
  Copy,
  ImagePlus,
  LineChart,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AngleUnit } from '../utils/scientificEngine';
import { HistoryEntry } from '../utils/calculatorEngine';

export interface AiStep {
  label: string;
  expression: string;
  explanation: string;
}

export interface AiSolveResponse {
  title: string;
  category: string;
  finalAnswer: string;
  calculatorExpression: string;
  numericValue: string;
  unit: string;
  plotFunctions: string[];
  steps: AiStep[];
  summary: string;
}

export interface PendingAiAnalysis {
  expression: string;
  result: string;
  nonce: number;
}

interface AiMathStudioProps {
  angleUnit: AngleUnit;
  pendingAnalysis: PendingAiAnalysis | null;
  onConsumePendingAnalysis: () => void;
  onInsertExpression: (expr: string) => void;
  onPlotFunctions: (fns: string[]) => void;
  onCommitHistory: (entry: HistoryEntry) => void;
}

const SAMPLE_PROMPTS = [
  'Find roots, derivative, and extrema of f(x) = x^3 - 6*x^2 + 9*x + 1',
  'Orbital velocity of a satellite 400 km above Earth (R = 6371 km, GM = 3.986e14)',
  'Compound $10,000 at 6.5% annual interest compounded monthly for 12 years',
  'Solve the system: 3x + 2y = 19 and 5x - 4y = 7',
];

export function AiMathStudio({
  angleUnit,
  pendingAnalysis,
  onConsumePendingAnalysis,
  onInsertExpression,
  onPlotFunctions,
  onCommitHistory,
}: AiMathStudioProps) {
  const [prompt, setPrompt] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [solution, setSolution] = useState<AiSolveResponse | null>(null);
  const [copiedAnswer, setCopiedAnswer] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const runSolveRequest = useCallback(
    async (payload: {
      endpoint: '/api/ai/solve' | '/api/ai/assist';
      body: Record<string, unknown>;
      historyLabel: string;
    }) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const resp = await fetch(payload.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload.body),
        });

        const contentType = resp.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(
            'AI backend endpoint is unavailable in this environment. Run via the GroovyCore Node server with GEMINI_API_KEY configured.'
          );
        }

        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data?.error || `Request failed (${resp.status})`);
        }

        const parsed = data as AiSolveResponse;
        setSolution(parsed);

        const numeric = Number(parsed.numericValue);
        if (parsed.numericValue && Number.isFinite(numeric)) {
          onCommitHistory({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            expression: parsed.calculatorExpression || payload.historyLabel,
            result: parsed.finalAnswer,
            numericResult: numeric,
            timestamp: Date.now(),
            mode: 'AI',
          });
        }
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to reach AI Math Studio service.'
        );
      } finally {
        setLoading(false);
      }
    },
    [onCommitHistory]
  );

  useEffect(() => {
    if (!pendingAnalysis) return;
    const { expression, result } = pendingAnalysis;
    onConsumePendingAnalysis();
    setPrompt(`Analyze and derive: ${expression} = ${result}`);
    runSolveRequest({
      endpoint: '/api/ai/assist',
      body: {
        mode: 'analyze',
        expression,
        result,
        angleUnit,
        query: 'Explain each mathematical step, identities used, and verify the result.',
      },
      historyLabel: expression,
    });
  }, [pendingAnalysis, angleUnit, onConsumePendingAnalysis, runSolveRequest]);

  const handleImageFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a valid image file (PNG, JPEG, WEBP, or GIF).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Image exceeds 6 MB limit. Please upload a smaller image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
        setImageMimeType(file.type);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
          return;
        }
      }
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() && !imagePreview) {
      setErrorMsg('Enter a math problem or attach an equation image.');
      return;
    }
    runSolveRequest({
      endpoint: '/api/ai/solve',
      body: {
        prompt: prompt.trim(),
        imageBase64: imagePreview ?? '',
        imageMimeType,
        angleUnit,
      },
      historyLabel: prompt.trim().slice(0, 48) || 'Image problem',
    });
  };

  const handleCopyAnswer = async () => {
    if (!solution?.finalAnswer) return;
    try {
      await navigator.clipboard.writeText(solution.finalAnswer);
      setCopiedAnswer(true);
      window.setTimeout(() => setCopiedAnswer(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section
      aria-label="AI Math Studio"
      className="bg-[#0B111C] border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-sky-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
            Equation AI
          </h2>
          <span className="text-slate-600 select-none">·</span>
          <span className="text-xs font-mono text-slate-400">
            Natural Language, Word Problems &amp; Equation Vision ({angleUnit})
          </span>
        </div>
      </div>

      {/* Prompt & Image Drop Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="bg-[#060A11] border border-slate-800/90 rounded-2xl p-3 focus-within:border-sky-500/60 transition-colors">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Ask any math, calculus, physics, or finance problem — or paste an equation screenshot (Ctrl+V)..."
            aria-label="AI math problem prompt"
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none resize-y"
          />

          {imagePreview && (
            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={imagePreview}
                  alt="Uploaded math problem"
                  className="h-16 w-auto rounded-lg border border-slate-700 object-contain bg-black/40"
                />
                <span className="text-xs font-mono text-slate-400">
                  Equation image attached
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setImagePreview(null);
                  setImageMimeType('');
                }}
                aria-label="Remove image"
                className="p-1 text-slate-400 hover:text-amber-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="mt-2 pt-2 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageFile(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-sky-300 bg-[#0C1320] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Attach Equation Image</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || (!prompt.trim() && !imagePreview)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-slate-950 bg-sky-500 hover:bg-sky-400 disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Solving...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Solve with AI</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Example Presets */}
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setPrompt(sample)}
              className="px-2.5 py-1 text-[11px] text-slate-300 hover:text-sky-300 bg-[#0E1624] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors text-left cursor-pointer truncate max-w-full sm:max-w-[290px]"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {/* Error Notice */}
      {errorMsg && (
        <div
          role="alert"
          className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-200"
        >
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Structured Solution Output */}
      {solution && (
        <div className="bg-[#060A11] border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-sky-400">
                {solution.category}
                {solution.unit ? ` · ${solution.unit}` : ''}
              </div>
              <h3 className="text-base font-semibold text-slate-100 mt-0.5">
                {solution.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyAnswer}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-300 hover:text-sky-300 bg-[#0C1320] border border-slate-800 rounded-lg cursor-pointer"
              >
                {copiedAnswer ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-sky-400" />
                    <span className="text-sky-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              {(solution.calculatorExpression || solution.numericValue) && (
                <button
                  type="button"
                  onClick={() =>
                    onInsertExpression(
                      solution.calculatorExpression || solution.numericValue
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 rounded-lg cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Send to Calculator</span>
                </button>
              )}

              {solution.plotFunctions && solution.plotFunctions.length > 0 && (
                <button
                  type="button"
                  onClick={() => onPlotFunctions(solution.plotFunctions)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 rounded-lg cursor-pointer"
                >
                  <LineChart className="w-3.5 h-3.5" />
                  <span>Plot on Graph</span>
                </button>
              )}
            </div>
          </div>

          {/* Final Answer */}
          <div className="bg-[#0B111C] border border-slate-800/80 rounded-xl px-4 py-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Final Answer
            </div>
            <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-sky-300 mt-1 break-words">
              {solution.finalAnswer}
            </div>
            {solution.calculatorExpression && (
              <div className="font-mono text-xs text-slate-400 mt-1.5">
                Expression: <span className="text-slate-200">{solution.calculatorExpression}</span>
              </div>
            )}
          </div>

          {/* Ordered Step-by-Step Derivation */}
          {solution.steps && solution.steps.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Step-by-Step Derivation
              </div>
              <ol className="flex flex-col gap-2">
                {solution.steps.map((step, index) => (
                  <li
                    key={`${step.label}-${index}`}
                    className="bg-[#0B111C] border border-slate-800/70 rounded-xl p-3 flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-lg bg-[#0E1624] border border-slate-700 text-sky-300 font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-200">{step.label}</div>
                      {step.expression && (
                        <div className="font-mono text-sm text-sky-300 mt-1 break-words">
                          {step.expression}
                        </div>
                      )}
                      {step.explanation && (
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          {step.explanation}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {solution.summary && (
            <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
              {solution.summary}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
