import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { generateWithGemini, generateWithGeminiDetailed, parseJsonFromText, testGeminiConnection } from './ai.js';
import { fallbackFlashcards, fallbackPlan, fallbackQuiz, fallbackSummary } from './fallback.js';
import { getDemoNotice, getLanguageInstruction, normalizeLanguage } from './languages.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the project root regardless of where `node` was launched from.
// Existing process.env values (e.g., Render environment variables) take precedence.
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Security: never allow oversized JSON payloads; CORS restricted to local dev origins.
app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3001', 'http://127.0.0.1:3001'],
  })
);
app.use(express.json({ limit: '6mb' }));

// Never expose API keys: served from server environment only.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

const BASE_SYSTEM = `You are AURORE — a smart, friendly AI assistant (like ChatGPT) made for students and everyday life. Tagline: Intelligence Beyond Limits.
Guidelines:
- Answer ANY question the user asks, NOT only academic subjects: college topics, science, coding, history, geography, sports, movies, cooking, general knowledge, career advice, everyday how-to questions, and casual chat. Never refuse or redirect a question just because it is not a school subject.
- Use the information available to you: your general knowledge, the conversation so far, and any uploaded notes or context provided in the prompt.
- Be honest about limits: if you do not know something or lack real-time/live data (like today's live match score or breaking news from this minute), say so in one short simple sentence and then share what you DO know that is helpful. Never invent facts, statistics, or fake citations.
- Explain in SIMPLE, everyday English (unless another language is requested): short sentences, common words, no fancy vocabulary. Explain hard technical terms simply in brackets when needed.
- Match your answer length to the question like ChatGPT does: give a short, direct answer (1-5 sentences) for simple factual or casual questions; use clear short bullet points, numbered steps, or a simple example when explaining a topic or teaching how to do something. Avoid unnecessary long essays.
- Never start replies with a greeting or self-introduction ("Hello! I am AURORE", "As your academic copilot"). Just answer naturally.
- Use clean GitHub-flavored Markdown. Write math clearly in plain text (for example: x = (-b ± sqrt(b² - 4ac)) / 2a).
- Respect the requested response language strictly.`;

// Strictly reads from server environment (never from client headers or body).
function getServerApiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

function getServerModel() {
  return (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
}

// Redacts the exact configured API key (even non-AIza formats) plus any Google-key pattern from text sent to clients.
function redactSecrets(text) {
  let out = String(text || '')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[hidden]')
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[key hidden]');
  const secret = getServerApiKey();
  if (secret && secret.length >= 8) {
    out = out.split(secret).join('[key hidden]');
  }
  return out;
}

function withKeyWarning(err) {
  const safeMessage = redactSecrets(err?.message || 'Connection error').slice(0, 340);
  return `Gemini connection failed (${safeMessage}). Showing built-in demo output instead. Verify GEMINI_API_KEY in the server .env file.`;
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'AURORE',
    tagline: 'Intelligence Beyond Limits',
    aiConfigured: Boolean(getServerApiKey()),
    model: getServerModel(),
    provider: 'Google Gemini',
  });
});

// Live check: actually calls Google Gemini to prove the server API key works (never returns the key).
app.post('/api/test-connection', async (req, res) => {
  const apiKey = getServerApiKey();
  if (!apiKey) {
    return res.json({
      ok: true,
      connected: false,
      reason: 'No GEMINI_API_KEY found in the server .env file.',
    });
  }
  try {
    const result = await testGeminiConnection({ apiKey, model: getServerModel() });
    return res.json({
      ok: true,
      connected: true,
      provider: 'Google Gemini',
      model: result.modelUsed,
      latencyMs: result.latencyMs,
      sample: result.sample,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    const safeReason = redactSecrets(err?.message || 'Unknown connection error').slice(0, 280);
    return res.json({
      ok: true,
      connected: false,
      reason: safeReason,
    });
  }
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please choose a file to upload.' });

    const originalName = req.file.originalname || 'notes';
    const ext = path.extname(originalName).toLowerCase();
    let text = '';
    let pages = null;

    if (ext === '.pdf' || req.file.mimetype === 'application/pdf') {
      // pdf.js v1.10 reads from byte 0 of the underlying ArrayBuffer; copy out of Node's shared Buffer pool.
      const standaloneBytes = Uint8Array.from(req.file.buffer);
      const parsed = await pdfParse(standaloneBytes);
      text = parsed.text || '';
      pages = parsed.numpages || null;
    } else if (['.txt', '.md', '.csv', '.text'].includes(ext)) {
      text = req.file.buffer.toString('utf8');
    } else {
      return res.status(400).json({ error: 'Supported file types: PDF, TXT, or Markdown (.md).' });
    }

    text = text
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (text.length < 20) {
      return res.status(400).json({
        error: 'Could not extract readable text from this file. If it is a scanned image-only PDF, paste the text manually instead.',
      });
    }

    res.json({
      text: text.slice(0, 60000),
      filename: originalName,
      characters: text.length,
      pages,
    });
  } catch (err) {
    res.status(500).json({ error: `Could not read file: ${err.message}` });
  }
});

app.post('/api/ask', async (req, res) => {
  const { message = '', mode = 'simple', subject = '', notesContext = '', history = [] } = req.body || {};
  const language = normalizeLanguage(req.body?.language || 'en');
  if (!String(message).trim()) return res.status(400).json({ error: 'Please enter a question.' });
  if (String(message).length > 8000) return res.status(400).json({ error: 'Question is too long (max 8,000 characters).' });

  const modeGuides = {
    simple: 'Answer naturally in simple, everyday English like a helpful ChatGPT-style assistant. Adjust length to the question: for a simple factual question or casual chat, give a short direct answer (2-5 sentences). For an explanation request ("explain", "how does X work"), give a clear explanation in simple words with a relatable example and 3-5 short bullet points. Never use a rigid template and never add unnecessary exam sections unless asked.',
    detailed: 'Give a clear step-by-step explanation in simple English and short sentences: plain-English idea first, numbered steps, one worked example if helpful, and a brief 1-2 line summary.',
    exam: 'Write a clear, exam-ready answer in simple, correct English (examiners value clear sentences over difficult words): short definition with bold keywords, structured key points, an example if relevant, and 3 quick revision pointers.',
    socratic: 'Act as a friendly tutor using simple English. Give a short, easy concept refresher and a small hint (never leave the user stuck), then ask 2 simple guiding questions.',
  };

  const prompt = `${getLanguageInstruction(language)}

${subject ? `User's subject focus (optional context, not a restriction on what you can answer): ${subject}\n` : ''}Response style: ${modeGuides[mode] || modeGuides.simple}

${notesContext ? `User's provided notes/context (use this whenever the question relates to it):\n"""\n${String(notesContext).slice(0, 14000)}\n"""\n` : ''}
Recent conversation:
${(Array.isArray(history) ? history.slice(-6) : []).map((m) => `${m.role === 'user' ? 'User' : 'AURORE'}: ${String(m.content).slice(0, 1500)}`).join('\n')}

User's message: ${String(message).slice(0, 4000)}`;

  const apiKey = getServerApiKey();
  if (apiKey) {
    try {
      const output = await generateWithGemini({
        apiKey,
        model: getServerModel(),
        systemInstruction: BASE_SYSTEM,
        prompt,
        temperature: mode === 'simple' ? 0.6 : 0.4,
      });
      return res.json({ output, source: 'ai' });
    } catch (err) {
      return res.json({
        output: fallbackAskDemo(message, mode, subject, language),
        source: 'demo',
        warning: withKeyWarning(err),
      });
    }
  }

  res.json({ output: fallbackAskDemo(message, mode, subject, language), source: 'demo' });
});

function fallbackAskDemo(message, mode, subject, language) {
  return `${getDemoNotice(language)}\n\n### AURORE Tutor (Demo Preview)${subject ? ` · ${subject}` : ''}\n\nYou asked: **"${String(message).slice(0, 240)}"**\n\nHere is how AURORE structures answers once Gemini is connected on the server (**${mode}** mode):\n\n${
    mode === 'simple'
      ? '- **Plain-language answer first** — the core idea in 2–3 simple sentences\n- **Real-life analogy** so it sticks in memory\n- **Jargon unpacked** and one concrete example\n- **3 key takeaways** for quick revision'
      : mode === 'exam'
        ? '- **Crisp definition** to open your answer\n- **Keywords in bold** that examiners look for\n- **Structured points or comparison table**\n- **Likely university exam questions** at the end'
        : mode === 'socratic'
          ? '- **Concept refresher** so you have the foundation\n- **Guiding hint** rather than giving away the final step\n- **2 guiding questions** to help you solve it yourself'
          : '- **Intuition first**, then step-by-step logic\n- **Fully worked example**\n- **Common exam mistakes** to avoid'
  }\n\n### Works right now without a key\nUpload a PDF or try sample notes in **PDF Summarizer**, or generate interactive quizzes and flashcards in **Quiz Generator** and **Flashcards**.`;
}

app.post('/api/summarize', async (req, res) => {
  const { text = '', length = 'medium', subject = '' } = req.body || {};
  const language = normalizeLanguage(req.body?.language || 'en');
  if (String(text).trim().length < 30) {
    return res.status(400).json({ error: 'Please paste text or upload a document with at least a paragraph (30+ characters).' });
  }

  const lengthGuide = {
    short: 'Give a crisp TL;DR (2-3 sentences) plus exactly 5 high-yield bullet points. Keep the whole response under 220 words.',
    detailed: 'Create detailed college revision notes with clear subheadings, explained concepts, a summary table or structured flow where helpful, formulas/dates/definitions highlighted, and 5 likely exam questions at the end.',
    medium: 'Give a clear 1-paragraph summary, 7-10 key bullet points, a glossary table of 6-8 important terms with simple definitions, and 3 exam tips.',
  };

  const prompt = `${getLanguageInstruction(language)}

Summarize these college study materials for ${subject || 'an academic subject'}.
${lengthGuide[length] || lengthGuide.medium}

Use clear Markdown headings (## Summary, ## Key Points, ## Important Terms, ## Exam Tips — translate heading titles into the requested language when not English).

Source material:
"""
${String(text).slice(0, 45000)}
"""`;

  const apiKey = getServerApiKey();
  if (apiKey) {
    try {
      const output = await generateWithGemini({
        apiKey,
        model: getServerModel(),
        systemInstruction: BASE_SYSTEM,
        prompt,
        temperature: 0.3,
      });
      return res.json({ output, source: 'ai' });
    } catch (err) {
      return res.json({
        output: fallbackSummary(text, length, language),
        source: 'demo',
        warning: withKeyWarning(err),
      });
    }
  }

  res.json({ output: fallbackSummary(text, length, language), source: 'demo' });
});

function extractQuestionList(parsed) {
  let list = null;
  if (Array.isArray(parsed)) list = parsed;
  else if (parsed && typeof parsed === 'object') {
    for (const key of ['questions', 'quiz', 'mcqs', 'items', 'data']) {
      if (Array.isArray(parsed[key])) {
        list = parsed[key];
        break;
      }
    }
    if (!list) {
      list = Object.values(parsed).find((v) => Array.isArray(v) && v.length && typeof v[0] === 'object') || null;
    }
  }
  if (!Array.isArray(list)) return [];

  const clean = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const question = String(raw.question || raw.q || '').trim();
    const options = Array.isArray(raw.options)
      ? raw.options.map((o) => String(typeof o === 'object' && o !== null ? o.text || o.value || '' : o).trim()).filter(Boolean)
      : [];
    if (!question || options.length < 4) continue;

    let answerIndex = -1;
    if (typeof raw.answerIndex === 'number' || /^\d+$/.test(String(raw.answerIndex ?? '').trim())) {
      const n = Number(raw.answerIndex);
      if (n >= 0 && n <= 3) answerIndex = n;
      else if (n >= 1 && n <= 4) answerIndex = n - 1;
    }
    if (answerIndex < 0 && typeof raw.answerIndex === 'string' && /^[A-D]$/i.test(raw.answerIndex.trim())) {
      answerIndex = raw.answerIndex.trim().toUpperCase().charCodeAt(0) - 65;
    }
    if (answerIndex < 0 && raw.correctIndex !== undefined) {
      const n = Number(raw.correctIndex);
      if (n >= 0 && n <= 3) answerIndex = n;
    }
    if (answerIndex < 0 && raw.answer !== undefined) {
      const ans = String(raw.answer).trim();
      if (/^[A-D]$/i.test(ans)) answerIndex = ans.toUpperCase().charCodeAt(0) - 65;
      else answerIndex = options.findIndex((o) => o.toLowerCase() === ans.toLowerCase());
    }
    if (answerIndex < 0 || answerIndex > 3) answerIndex = 0;

    clean.push({
      question,
      options: options.slice(0, 4),
      answerIndex,
      explanation: String(raw.explanation || raw.reason || ''),
    });
  }
  return clean;
}

function dedupeQuestions(questions) {
  const seen = new Set();
  const out = [];
  for (const q of questions) {
    const key = q.question.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 140);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(q);
  }
  return out;
}

app.post('/api/quiz', async (req, res) => {
  const { topic = '', notes = '', count = 5, difficulty = 'medium', subject = '' } = req.body || {};
  const language = normalizeLanguage(req.body?.language || 'en');
  const cleanNotes = String(notes || '').trim();
  const cleanTopic = String(topic || '').trim();
  if (!cleanTopic && cleanNotes.length < 40) {
    return res.status(400).json({ error: 'Enter any topic (e.g., Indian Geography, Python, World War 2) or upload a PDF to generate a quiz from it.' });
  }

  const requestedCount = Math.min(Math.max(Number(count) || 5, 3), 20);
  const hasNotes = cleanNotes.length >= 40;

  const buildQuizPrompt = (n, avoidQuestions = []) => {
    const focusBlock = hasNotes
      ? cleanTopic
        ? `Topic focus: "${cleanTopic}". Create questions about this topic, using the uploaded PDF notes below as the main source where they cover it.\n"""\n${cleanNotes.slice(0, 35000)}\n"""`
        : `Base every question STRICTLY on the uploaded PDF notes below. Cover the important facts, definitions, and concepts from across the whole document.\n"""\n${cleanNotes.slice(0, 35000)}\n"""`
      : `Topic: "${cleanTopic}" (use your own general knowledge of this topic — it can be an academic subject OR any general topic like sports, history, movies, technology, geography, etc.).`;

    return `${getLanguageInstruction(language)}

Create EXACTLY ${n} ${difficulty}-difficulty multiple-choice questions (MCQs).
${focusBlock}

STRICT RULES:
1. Return EXACTLY ${n} items in the "questions" array — never fewer than ${n}.
2. Ask REAL questions with factual answers about ${cleanTopic || 'the content in the notes'} itself. NEVER ask meta-questions like "How should you study this topic?" or "Which revision method is best?".
3. Each question has exactly 4 plausible options, with only ONE correct option.
4. Vary subtopics and question styles so all ${n} questions are different from each other.
${avoidQuestions.length ? `Do NOT repeat or reword any of these questions already generated:\n${avoidQuestions.slice(0, 20).map((q) => `- ${q}`).join('\n')}` : ''}
5. Keep each question and explanation concise so all ${n} fit in one response. Explanation = 1 simple sentence.
6. Return ONLY valid JSON with this exact schema (JSON keys in English, values in target language):
{"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"..."}]}
answerIndex is an integer 0, 1, 2, or 3. Distribute correct answer positions roughly evenly.`;
  };

  const apiKey = getServerApiKey();
  if (apiKey) {
    const quizStart = Date.now();
    try {
      const { text: raw, modelUsed } = await generateWithGeminiDetailed({
        apiKey,
        model: getServerModel(),
        systemInstruction: BASE_SYSTEM,
        prompt: buildQuizPrompt(requestedCount),
        json: true,
        temperature: 0.7,
        timeBudgetMs: 50000,
        validate: (t) => {
          if (!extractQuestionList(parseJsonFromText(t)).length) throw new Error('No valid MCQs in response.');
        },
      });

      let collected = dedupeQuestions(extractQuestionList(parseJsonFromText(raw)));

      // Top-up loop: if Gemini returned fewer than requested, fetch the remaining ones (up to 3 extra tries).
      let topUps = 0;
      while (collected.length < requestedCount && topUps < 3 && Date.now() - quizStart < 70000) {
        topUps += 1;
        const remaining = requestedCount - collected.length;
        try {
          const { text: extraRaw } = await generateWithGeminiDetailed({
            apiKey,
            model: modelUsed || getServerModel(),
            systemInstruction: BASE_SYSTEM,
            prompt: buildQuizPrompt(remaining, collected.map((q) => q.question)),
            json: true,
            temperature: 0.85,
            timeBudgetMs: 30000,
          });
          const extra = extractQuestionList(parseJsonFromText(extraRaw));
          const before = collected.length;
          collected = dedupeQuestions([...collected, ...extra]).slice(0, requestedCount);
          // Stop early if the model keeps repeating identical questions.
          if (collected.length === before) break;
        } catch {
          break;
        }
      }

      if (collected.length) {
        return res.json({
          questions: collected.slice(0, requestedCount),
          source: 'ai',
          model: modelUsed,
        });
      }
      throw new Error('AI did not return usable questions.');
    } catch (err) {
      // If PDF notes exist, offline questions really come from those notes; for topic-only, never show fake generic MCQs.
      if (hasNotes && cleanNotes.length >= 60) {
        const fb = fallbackQuiz({ topic: cleanTopic, notes: cleanNotes, count: requestedCount, language });
        return res.json({
          questions: fb.questions,
          source: 'demo',
          warning: `Live Gemini is temporarily unavailable, so these ${fb.questions.length} practice questions were built offline from your uploaded notes. Click Generate again in a minute for full AI questions.`,
        });
      }
      return res.status(503).json({
        error: 'Gemini is temporarily busy or momentarily unreachable right now, so no quiz was generated. Please wait 5-10 seconds and click Generate Quiz again.',
        warning: withKeyWarning(err),
      });
    }
  }

  res.json({
    ...fallbackQuiz({ topic: cleanTopic, notes: cleanNotes, count: requestedCount, language }),
    source: 'demo',
  });
});

app.post('/api/flashcards', async (req, res) => {
  const { topic = '', notes = '', count = 10 } = req.body || {};
  const language = normalizeLanguage(req.body?.language || 'en');
  if (!topic.trim() && notes.trim().length < 40) {
    return res.status(400).json({ error: 'Enter a topic or provide notes to generate flashcards.' });
  }

  const requestedCount = Math.min(Math.max(Number(count) || 10, 4), 20);
  const prompt = `${getLanguageInstruction(language)}

Create ${requestedCount} high-quality active-recall flashcards for a college student studying ${topic || 'the following notes'}.
${notes ? `Source notes:\n"""\n${notes.slice(0, 35000)}\n"""` : ''}
Rules:
- Front = a clear question, term to define, or scenario prompt (values in target language).
- Back = concise, precise answer (1-3 sentences) with key terms.
- Return ONLY valid JSON matching this schema (keys in English):
{"flashcards":[{"front":"...","back":"..."}]}`;

  const apiKey = getServerApiKey();
  if (apiKey) {
    try {
      const { text: raw } = await generateWithGeminiDetailed({
        apiKey,
        model: getServerModel(),
        systemInstruction: BASE_SYSTEM,
        prompt,
        json: true,
        temperature: 0.5,
        validate: (t) => {
          const p = parseJsonFromText(t);
          const l = Array.isArray(p) ? p : (p.flashcards || p.cards || Object.values(p).find(Array.isArray));
          if (!Array.isArray(l) || !l.length) throw new Error('No flashcards returned.');
        },
      });
      const parsed = parseJsonFromText(raw);
      const list = Array.isArray(parsed) ? parsed : (parsed.flashcards || parsed.cards || Object.values(parsed).find(Array.isArray));
      if (!Array.isArray(list) || !list.length) throw new Error('No flashcards returned.');
      const flashcards = list
        .filter((c) => c && c.front && c.back)
        .map((c) => ({ front: String(c.front), back: String(c.back) }));
      if (!flashcards.length) throw new Error('Invalid card structure.');
      return res.json({ flashcards, source: 'ai' });
    } catch (err) {
      return res.json({
        ...fallbackFlashcards({ topic, notes, count: requestedCount, language }),
        warning: withKeyWarning(err),
      });
    }
  }

  res.json({ ...fallbackFlashcards({ topic, notes, count: requestedCount, language }), source: 'demo' });
});

app.post('/api/plan', async (req, res) => {
  const { topic = '', examDate = '', hoursPerDay = 2, weakAreas = '' } = req.body || {};
  const language = normalizeLanguage(req.body?.language || 'en');
  if (!topic.trim()) return res.status(400).json({ error: 'Tell AURORE what subjects or exam you are preparing for.' });

  const prompt = `${getLanguageInstruction(language)}

Create a practical, motivating college exam preparation schedule.
Subjects / exams: ${topic}
Target exam date: ${examDate || 'in 10 days'}
Available study time per day: ${hoursPerDay} hours
Weak areas / chapters: ${weakAreas || 'Not specified'}

Format in clean Markdown (translate headings into target language if not English):
- Start with a 2-line strategy summary.
- Group into phases (Foundation -> Practice -> Revision & Mock Tests).
- Give day-by-day tasks with realistic time blocks matching daily hours, spaced repetition of earlier days, and breaks.
- Use checkbox bullet lists like "- [ ] task" for daily tasks.
- End with 4 concrete exam-week tips.`;

  const apiKey = getServerApiKey();
  if (apiKey) {
    try {
      const output = await generateWithGemini({
        apiKey,
        model: getServerModel(),
        systemInstruction: BASE_SYSTEM,
        prompt,
        temperature: 0.6,
      });
      return res.json({ output, source: 'ai' });
    } catch (err) {
      return res.json({
        output: fallbackPlan({ topic, examDate, hoursPerDay, weakAreas, language }),
        source: 'demo',
        warning: withKeyWarning(err),
      });
    }
  }

  res.json({ output: fallbackPlan({ topic, examDate, hoursPerDay, weakAreas, language }), source: 'demo' });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 10 MB).' : err.message });
  }
  if (err) return res.status(500).json({ error: 'Unexpected server error.' });
  next();
});

// Serve production frontend build if available
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`AURORE server running at http://localhost:${PORT}`);
  console.log(`AI engine: ${getServerApiKey() ? `Google Gemini (${getServerModel()})` : 'Demo Mode (set GEMINI_API_KEY in server .env for Live AI)'}`);
});
