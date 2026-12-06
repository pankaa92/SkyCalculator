import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai/web';

export interface CloudflareEnv {
  GEMINI_API_KEY?: string;
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
}

const MODEL_ID = 'gemini-4-hydrogen';
const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

interface SolveRequestBody {
  prompt?: unknown;
  imageBase64?: unknown;
  imageMimeType?: unknown;
  angleUnit?: unknown;
  currentExpression?: unknown;
}

interface AssistRequestBody {
  mode?: unknown;
  query?: unknown;
  expression?: unknown;
  result?: unknown;
  angleUnit?: unknown;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getGeminiClient(env: CloudflareEnv): GoogleGenAI | null {
  const apiKey = typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry<T>(operation: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: unknown) {
      lastError = error;
      const errObj = error as { status?: number; code?: number };
      const status = errObj?.status ?? errObj?.code;
      const isTransient = status === 429 || status === 503 || status === 500;
      if (!isTransient || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function extractApiError(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; code?: number; message?: string };
  const rawMessage = typeof err?.message === 'string' ? err.message : 'AI request failed.';
  const status =
    typeof err?.status === 'number' && err.status >= 400 && err.status < 600
      ? err.status
      : typeof err?.code === 'number' && err.code >= 400 && err.code < 600
        ? err.code
        : 500;

  if (status === 429) {
    return { status: 429, message: 'Rate limit reached. Please wait a moment and try again.' };
  }
  if (status === 401 || status === 403) {
    return { status, message: 'Server Gemini API credentials were rejected.' };
  }
  return { status, message: rawMessage };
}

const solveResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Short 3-7 word title summarizing the math or science problem.',
    },
    category: {
      type: Type.STRING,
      description:
        'Mathematical domain such as Calculus, Algebra, Physics, Statistics, Trigonometry, Linear Algebra, or Unit Conversion.',
    },
    finalAnswer: {
      type: Type.STRING,
      description: 'Concise final answer with units or symbolic form.',
    },
    calculatorExpression: {
      type: Type.STRING,
      description:
        'Valid deterministic GroovyCore expression using sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, sqrt, cbrt, ln, log10, log2, exp, abs, pi, e, ^, *, /, +, -, and parentheses if evaluable to a number. Empty string if purely symbolic.',
    },
    numericValue: {
      type: Type.STRING,
      description:
        'Plain decimal number string (e.g. "42.5") when finalAnswer has a single numeric scalar result, otherwise empty string.',
    },
    unit: {
      type: Type.STRING,
      description: 'Physical or mathematical unit if applicable, otherwise empty string.',
    },
    plotFunctions: {
      type: Type.ARRAY,
      description:
        'Up to 3 explicit f(x) right-hand-side expressions in variable x (e.g. "x^2 - 4*x + 3", "2*x - 4") when the problem involves curves, derivatives, integrals, or intersections. Empty array otherwise.',
      items: { type: Type.STRING },
    },
    steps: {
      type: Type.ARRAY,
      description: 'Ordered step-by-step mathematical derivation.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: 'Short step title.' },
          expression: { type: Type.STRING, description: 'Equation or transformation at this step.' },
          explanation: { type: Type.STRING, description: 'Brief explanation of why this step holds.' },
        },
        required: ['label', 'expression', 'explanation'],
      },
    },
    summary: {
      type: Type.STRING,
      description: '1-2 sentence synthesis of the solution.',
    },
  },
  required: [
    'title',
    'category',
    'finalAnswer',
    'calculatorExpression',
    'numericValue',
    'unit',
    'plotFunctions',
    'steps',
    'summary',
  ],
};

export function handleHealthRequest(): Response {
  return jsonResponse({ ok: true });
}

export async function handleSolveRequest(request: Request, env: CloudflareEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const ai = getGeminiClient(env);
  if (!ai) {
    return jsonResponse(
      { error: 'Equation AI requires GEMINI_API_KEY configured in Cloudflare secrets.' },
      503
    );
  }

  let body: SolveRequestBody;
  try {
    body = (await request.json()) as SolveRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const imageMimeType =
    typeof body.imageMimeType === 'string' ? body.imageMimeType.trim().toLowerCase() : '';
  const angleUnit =
    body.angleUnit === 'RAD' || body.angleUnit === 'GRAD' ? body.angleUnit : 'DEG';
  const currentExpression =
    typeof body.currentExpression === 'string' ? body.currentExpression.trim() : '';

  if (!prompt && !imageBase64) {
    return jsonResponse({ error: 'Enter a math problem or attach an equation image.' }, 400);
  }

  if (prompt.length > 4000) {
    return jsonResponse({ error: 'Problem prompt exceeds 4,000 character limit.' }, 400);
  }

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (imageBase64) {
    if (!ALLOWED_IMAGE_MIMES.has(imageMimeType)) {
      return jsonResponse({ error: 'Unsupported image format. Use PNG, JPEG, WEBP, or GIF.' }, 400);
    }
    const cleanedBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    if (cleanedBase64.length > 8_000_000) {
      return jsonResponse({ error: 'Image is too large. Please upload an image under 6 MB.' }, 400);
    }
    parts.push({
      inlineData: {
        mimeType: imageMimeType === 'image/jpg' ? 'image/jpeg' : imageMimeType,
        data: cleanedBase64,
      },
    });
  }

  const contextLine = currentExpression
    ? `Current calculator expression context: ${currentExpression}\n`
    : '';
  const userQuery =
    prompt || 'Transcribe and solve the mathematical expression or problem shown in the image.';

  parts.push({
    text: `${contextLine}Active angle mode: ${angleUnit}.\nProblem: ${userQuery}`,
  });

  try {
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: MODEL_ID,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction: [
            'You are a rigorous mathematical and scientific computation engine.',
            'Solve problems accurately, verify arithmetic before responding, and output clean structured JSON matching the schema.',
            'For calculatorExpression and plotFunctions, use explicit multiplication (*), caret (^) for powers, and standard function names: sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, sqrt, cbrt, ln, log10, log2, exp, abs, pi, e.',
            'Respect the provided angle mode (DEG, RAD, GRAD) for trigonometric computations.',
            'Never invent fabricated precision; round numericValue sensibly when irrational.',
          ].join(' '),
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: solveResponseSchema,
        },
      })
    );

    const rawText = response.text;
    if (!rawText) {
      return jsonResponse({ error: 'Empty response received from AI model.' }, 502);
    }

    return jsonResponse(JSON.parse(rawText));
  } catch (error: unknown) {
    const { status, message } = extractApiError(error);
    return jsonResponse({ error: message }, status);
  }
}

export async function handleAssistRequest(request: Request, env: CloudflareEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const ai = getGeminiClient(env);
  if (!ai) {
    return jsonResponse(
      { error: 'Equation AI requires GEMINI_API_KEY configured in Cloudflare secrets.' },
      503
    );
  }

  let body: AssistRequestBody;
  try {
    body = (await request.json()) as AssistRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const mode =
    body.mode === 'analyze' || body.mode === 'formula' || body.mode === 'convert'
      ? body.mode
      : 'formula';
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  const expression = typeof body.expression === 'string' ? body.expression.trim() : '';
  const result = typeof body.result === 'string' ? body.result.trim() : '';
  const angleUnit =
    body.angleUnit === 'RAD' || body.angleUnit === 'GRAD' ? body.angleUnit : 'DEG';

  if (!query && !expression) {
    return jsonResponse({ error: 'Provide a query or expression to analyze.' }, 400);
  }

  const promptText =
    mode === 'analyze'
      ? `Analyze and break down this calculation step-by-step in ${angleUnit} mode.\nExpression: ${expression}\nComputed Result: ${result}\nUser Question: ${query || 'Explain the mathematical steps, identities, and any domain caveats.'}`
      : `Translate this request into an exact mathematical calculation or formula in ${angleUnit} mode.\nRequest: ${query}`;

  try {
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: MODEL_ID,
        contents: promptText,
        config: {
          systemInstruction: [
            'You are a precision scientific calculator assistant.',
            'Convert natural language queries into executable calculator expressions, verify calculations, and provide clear mathematical derivations.',
            'Use * for multiplication, ^ for powers, and standard functions (sin, cos, tan, sqrt, ln, log10, log2, exp, abs, pi, e).',
          ].join(' '),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: solveResponseSchema,
        },
      })
    );

    const rawText = response.text;
    if (!rawText) {
      return jsonResponse({ error: 'Empty response received from AI model.' }, 502);
    }

    return jsonResponse(JSON.parse(rawText));
  } catch (error: unknown) {
    const { status, message } = extractApiError(error);
    return jsonResponse({ error: message }, status);
  }
}
