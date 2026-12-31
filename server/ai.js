// Stable Flash-Lite models first: fast (~1-3s) and NOT in the tiny 20/day preview-model free-tier cap.
const DEFAULT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

// Remember models whose per-DAY quota is exhausted so we don't waste calls retrying them repeatedly.
const dailyExhaustedUntil = new Map();

function getModelCandidates(preferredModel) {
  const list = [preferredModel, process.env.GEMINI_MODEL, ...DEFAULT_MODELS].filter(Boolean);
  return [...new Set(list)];
}

function isDailyQuotaError(message = '') {
  return /per day|PerDay|GenerateRequestsPerDay|requests per day/i.test(message);
}

function getRetryDelayMs(rawText) {
  try {
    const parsed = JSON.parse(rawText);
    const details = parsed?.error?.details || [];
    for (const d of details) {
      const sec = typeof d.retryDelay === 'string' ? parseFloat(d.retryDelay) : NaN;
      if (!Number.isNaN(sec) && sec > 0) return sec * 1000;
    }
    const m = String(parsed?.error?.message || '').match(/retry in ([\d.]+)s/i);
    if (m) return parseFloat(m[1]) * 1000;
  } catch {
    // ignore
  }
  return 60 * 60 * 1000;
}

function cleanModelError(rawText, status) {
  try {
    const parsed = JSON.parse(rawText);
    return parsed?.error?.message || `HTTP ${status}`;
  } catch {
    return rawText.slice(0, 240) || `HTTP ${status}`;
  }
}

export function parseJsonFromText(text) {
  const cleaned = String(text || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // fall through to array attempt
      }
    }
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
    }
    throw new Error('AI returned an unexpected response format.');
  }
}

function buildGenerationConfig(json, temperature, thinkingLevel) {
  return {
    temperature,
    maxOutputTokens: json ? 16384 : 8192,
    ...(json ? { responseMimeType: 'application/json' } : {}),
    ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
  };
}

async function callSingleModel({ apiKey, modelName, systemInstruction, prompt, json, temperature, timeoutMs, thinkingLevel }) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: buildGenerationConfig(json, temperature, thinkingLevel),
      }),
    }
  );
}

async function runGeminiWithFallback({
  apiKey,
  model,
  systemInstruction,
  prompt,
  json = false,
  temperature = 0.6,
  thinkingLevel = 'low',
  timeBudgetMs = 75000,
  validate = null,
}) {
  const allModels = getModelCandidates(model);
  const now = Date.now();
  const freshModels = allModels.filter((m) => (dailyExhaustedUntil.get(m) || 0) <= now);
  const staleModels = allModels.filter((m) => (dailyExhaustedUntil.get(m) || 0) > now);
  // Try non-exhausted models first; keep exhausted ones as a last resort.
  const orderedModels = [...freshModels, ...staleModels];

  const startedAt = Date.now();
  let lastError = null;

  // Two passes so momentary 503 "high demand" spikes are retried instead of giving up.
  for (let pass = 0; pass < 2; pass++) {
    for (const modelName of orderedModels) {
      if (Date.now() - startedAt > timeBudgetMs && lastError) break;
      // Skip daily-exhausted models on pass 2 if we already have other errors.
      if (pass === 1 && (dailyExhaustedUntil.get(modelName) || 0) > Date.now()) continue;

      let useThinkingLevel = thinkingLevel;
      // Inner retry allows a model that rejects thinkingLevel to run without it.
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const remainingMs = timeBudgetMs - (Date.now() - startedAt);
          if (remainingMs < 3000 && lastError) break;
          const timeoutMs = Math.max(5000, Math.min(40000, remainingMs || 40000));
          const response = await callSingleModel({
            apiKey,
            modelName,
            systemInstruction,
            prompt,
            json,
            temperature,
            timeoutMs,
            thinkingLevel: useThinkingLevel,
          });

          if (!response.ok) {
            const raw = await response.text();
            const message = cleanModelError(raw, response.status);
            lastError = new Error(message);

            if (response.status === 401 || /API_KEY_INVALID|API key not valid/i.test(message)) {
              throw lastError;
            }
            // Model doesn't understand thinkingConfig format -> retry this model without it.
            if (response.status === 400 && /thinking|INVALID_ARGUMENT|invalid argument/i.test(message) && useThinkingLevel && attempt === 0) {
              useThinkingLevel = null;
              continue;
            }
            if (response.status === 429 && isDailyQuotaError(message)) {
              const until = Date.now() + Math.min(Math.max(getRetryDelayMs(raw), 10 * 60 * 1000), 24 * 60 * 60 * 1000);
              dailyExhaustedUntil.set(modelName, until);
            }
            // Unavailable (404), model-specific permission (403), quota (429) or overload (503): try next candidate.
            break;
          }

          const data = await response.json();
          const text = (data?.candidates?.[0]?.content?.parts || [])
            .map((part) => part.text || '')
            .join('')
            .trim();

          if (!text) {
            lastError = new Error('Gemini returned an empty response. Please try again.');
            break;
          }

          if (typeof validate === 'function') {
            validate(text);
          }

          return { text, modelUsed: modelName };
        } catch (error) {
          lastError = error.name === 'TimeoutError' ? new Error('Gemini request timed out. Please try again.') : error;
          if (/API key not valid|API_KEY_INVALID/i.test(String(lastError?.message))) {
            throw lastError;
          }
          // Validation errors (e.g. bad JSON structure) should move on to the next model candidate.
          break;
        }
      }
    }
  }

  throw lastError || new Error('Unable to reach Gemini right now.');
}

export async function generateWithGemini(options) {
  const result = await runGeminiWithFallback(options);
  return result.text;
}

export async function generateWithGeminiDetailed(options) {
  return runGeminiWithFallback(options);
}

// Performs a real (tiny) live Gemini call so users can verify their API key is actually working.
export async function testGeminiConnection({ apiKey, model }) {
  const startedAt = Date.now();
  const { text, modelUsed } = await runGeminiWithFallback({
    apiKey,
    model,
    systemInstruction: 'You are a connection health-check bot. Reply with one short word only.',
    prompt: 'Reply with exactly this single word: CONNECTED',
    temperature: 0,
    timeBudgetMs: 60000,
  });
  return {
    modelUsed,
    latencyMs: Date.now() - startedAt,
    sample: text.slice(0, 80),
  };
}
