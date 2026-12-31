import { getDemoNotice, normalizeLanguage } from './languages.js';

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'although', 'always', 'among',
  'another', 'any', 'are', 'because', 'been', 'before', 'being', 'between', 'both', 'but', 'can',
  'cannot', 'could', 'during', 'each', 'either', 'else', 'enough', 'especially', 'etc', 'even',
  'ever', 'every', 'few', 'for', 'from', 'further', 'generally', 'given', 'had', 'has', 'have',
  'having', 'hence', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'however',
  'into', 'its', 'itself', 'just', 'may', 'might', 'more', 'most', 'much', 'must', 'near', 'nearly',
  'necessary', 'need', 'needs', 'neither', 'never', 'nevertheless', 'next', 'nor', 'not', 'now',
  'often', 'one', 'only', 'onto', 'other', 'otherwise', 'our', 'ours', 'ourselves', 'out', 'over',
  'own', 'per', 'perhaps', 'possible', 'rather', 'really', 'same', 'seem', 'seems', 'several',
  'shall', 'she', 'should', 'since', 'some', 'sometimes', 'still', 'such', 'than', 'that', 'the',
  'their', 'theirs', 'them', 'themselves', 'then', 'there', 'therefore', 'these', 'they', 'this',
  'those', 'though', 'through', 'thus', 'together', 'too', 'toward', 'under', 'unless', 'until',
  'upon', 'use', 'used', 'using', 'very', 'was', 'way', 'well', 'were', 'what', 'when', 'where',
  'whether', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'within', 'without', 'would',
  'yet', 'you', 'your', 'yours', 'yourself', 'yourselves', 'and', 'process', 'called', 'occurs',
]);

function splitSentences(text = '') {
  return String(text)
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 35);
}

function extractTerms(text, limit = 10) {
  const counts = new Map();
  const words = String(text).match(/[A-Za-z][A-Za-z-]{3,}/g) || [];
  for (const word of words) {
    const lower = word.toLowerCase();
    if (STOP_WORDS.has(lower)) continue;
    counts.set(lower, (counts.get(lower) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([term]) => term);
}

export function fallbackSummary(text, length = 'medium', language = 'en') {
  const lang = normalizeLanguage(language);
  const demoNote = getDemoNotice(lang);
  const clean = String(text || '').trim();

  if (clean.length < 40) {
    return `## Add Your Study Material\n\nPaste at least a paragraph of notes (or upload a **PDF, TXT, or Markdown file**) and AURORE will turn it into:\n\n- **A clear summary** of the main ideas\n- **Key points** worth remembering\n- **Important terms** to revise\n- **Exam tips** and likely questions\n\n> Try one of the **Sample Notes** buttons on the left to see AURORE in action right away.\n\n*${demoNote}*`;
  }

  const sentences = splitSentences(clean);
  const terms = extractTerms(clean, 12);
  const termWeights = new Map(terms.map((t, i) => [t, terms.length - i]));

  const scored = (sentences.length ? sentences : [clean]).map((sentence, index) => {
    const words = sentence.toLowerCase().match(/[a-z][a-z-]{3,}/g) || [];
    const score = words.reduce((sum, w) => sum + (termWeights.get(w) || 0), 0) / Math.max(words.length ** 0.5, 1);
    return { sentence, index, score: score + (index === 0 ? 2 : 0) };
  });

  const count = length === 'short' ? 4 : length === 'detailed' ? 12 : 7;
  const chosen = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(count, scored.length))
    .sort((a, b) => a.index - b.index);

  const label = length === 'short' ? 'Quick TL;DR' : length === 'detailed' ? 'Detailed Chapter Notes' : 'Smart Summary';
  const keyPoints = chosen.slice(0, length === 'short' ? 4 : 6).map((s) => `- ${s.sentence}`);
  const termBullets = terms.slice(0, length === 'detailed' ? 10 : 6).map((term) => {
    const match = sentences.find((s) => s.toLowerCase().includes(term));
    const snippet = match ? (match.length > 170 ? `${match.slice(0, 167)}...` : match) : `Review how **${term}** connects to the main ideas above.`;
    return `- **${term.charAt(0).toUpperCase() + term.slice(1)}:** ${snippet}`;
  });

  const topTerms = terms.slice(0, 3).map((t) => t.charAt(0).toUpperCase() + t.slice(1));

  return `## ${label}\n\n${chosen.map((s) => s.sentence).join(' ')}\n\n## Key Points to Remember\n\n${keyPoints.join('\n')}\n\n## Important Terms & Definitions in Context\n\n${termBullets.join('\n')}\n\n## Exam Tips\n\n- Use **active recall**: close your notes and explain ${topTerms.map((t) => `**${t}**`).join(', ') || 'the core concepts'} aloud.\n- Convert the key points above into **flashcards**.\n- Practice writing a **5-mark answer** linking these concepts together in your own words.\n\n---\n*${demoNote}*`;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildClozeQuestions(notes, count) {
  const sentences = splitSentences(notes).filter((s) => s.length < 320);
  const pool = extractTerms(notes, 40);
  const questions = [];
  const usedTargets = new Set();

  for (const sentence of shuffle(sentences)) {
    if (questions.length >= count) break;
    const words = sentence.match(/[A-Za-z][A-Za-z-]{4,}/g) || [];
    const candidates = words.filter((w) => !STOP_WORDS.has(w.toLowerCase()) && !usedTargets.has(w.toLowerCase()));
    if (!candidates.length) continue;
    candidates.sort((a, b) => b.length - a.length);
    const target = candidates[0];
    usedTargets.add(target.toLowerCase());

    const distractors = shuffle(pool.filter((w) => w !== target.toLowerCase() && w.length >= 4)).slice(0, 3);
    if (distractors.length < 3) continue;

    const options = shuffle([target, ...distractors]);
    const blanked = sentence.replace(new RegExp(`\\b${target}\\b`, 'i'), '______');

    questions.push({
      question: `Fill in the blank: ${blanked}`,
      options,
      answerIndex: options.indexOf(target),
      explanation: `Complete statement from your notes: "${sentence}"`,
    });
  }

  return questions;
}

const STUDY_STRATEGY_QUESTIONS = (topic) => [
  {
    question: `When starting a new topic like "${topic}", which approach builds the strongest understanding?`,
    options: [
      'Break it into subtopics, learn one concept at a time, and explain each in your own words',
      'Highlight every line in the textbook without pausing',
      'Memorize answers word-for-word without reading definitions',
      'Skip practice problems and only watch videos',
    ],
    answerIndex: 0,
    explanation: 'Chunking and self-explanation reduce cognitive load and expose gaps in understanding.',
  },
  {
    question: `Which revision method is most effective for long-term retention of "${topic}"?`,
    options: [
      'Re-reading the same page five times in one sitting',
      'Active recall with spaced repetition and practice questions',
      'Copying notes neatly without testing yourself',
      'Studying only the night before the exam',
    ],
    answerIndex: 1,
    explanation: 'Retrieving information from memory (active recall) strengthens memory far more than passive re-reading.',
  },
  {
    question: 'You get a practice question on this topic wrong. What should you do next?',
    options: [
      'Ignore it and move on to easier topics',
      'Memorize only the final answer letter',
      'Read the explanation, find the exact misconception, and retry a similar question later',
      'Stop studying that subject completely',
    ],
    answerIndex: 2,
    explanation: 'Analyzing errors corrects misconceptions at the root and prevents repeating them in the exam.',
  },
  {
    question: 'How should you structure a high-scoring descriptive exam answer?',
    options: [
      'One long unstructured paragraph with no key terms',
      'Clear definition/introduction, structured key points with examples, and a short conclusion',
      'Only bullet points with no explanation',
      'Write everything you know about a different chapter',
    ],
    answerIndex: 1,
    explanation: 'Examiners award marks for clear structure, accurate terminology, and relevant supporting points.',
  },
];

export function fallbackQuiz({ topic = '', notes = '', count = 5, language = 'en' }) {
  const requested = Math.min(Math.max(Number(count) || 5, 3), 20);
  const fromNotes = notes && notes.trim().length > 60 ? buildClozeQuestions(notes, requested) : [];
  const fallbackPool = STUDY_STRATEGY_QUESTIONS(topic || 'this subject');
  const combined = [...fromNotes, ...fallbackPool].slice(0, requested);
  return {
    questions: combined,
    source: 'demo',
    notice: `${getDemoNotice(language)} ${notes ? 'Questions below were generated directly from your notes.' : 'Paste notes in PDF Summarizer to generate note-based questions offline.'}`,
  };
}

export function fallbackFlashcards({ topic = '', notes = '', count = 8, language = 'en' }) {
  const limit = Math.min(Math.max(Number(count) || 8, 4), 20);
  const terms = extractTerms(notes || topic, 20);
  const sentences = splitSentences(notes);
  const cards = [];

  for (const term of terms) {
    if (cards.length >= limit) break;
    const sentence = sentences.find((s) => s.toLowerCase().includes(term));
    if (sentence) {
      cards.push({
        front: `Explain "${term}" in the context of ${topic || 'these notes'}.`,
        back: sentence,
      });
    }
  }

  if (cards.length < 4) {
    return {
      flashcards: [
        { front: `What is the core idea behind "${topic || 'this topic'}"?`, back: 'Set GEMINI_API_KEY in your server .env file to generate accurate, topic-specific flashcards in any supported language.' },
        { front: `Name the 3 most important sub-concepts in "${topic || 'this topic'}".`, back: 'Use AI Chatbot with Step-by-Step or Exam-Ready mode to get a structured breakdown of key subtopics.' },
        { front: 'What is active recall?', back: 'Actively retrieving an answer from memory (like using flashcards) instead of passively re-reading notes.' },
        { front: 'What is spaced repetition?', back: 'Reviewing material at increasing intervals (e.g., day 1, day 3, day 7) to strengthen long-term memory.' },
      ],
      notice: getDemoNotice(language),
    };
  }

  return { flashcards: cards, notice: getDemoNotice(language) };
}

export function fallbackPlan({ topic = '', examDate = '', hoursPerDay = 2, weakAreas = '', language = 'en' }) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = examDate ? new Date(examDate) : new Date(now.getTime() + 7 * 86400000);
  const diffDays = Math.ceil((target - now) / 86400000);
  const days = Math.min(Math.max(Number.isFinite(diffDays) && diffDays > 0 ? diffDays : 7, 3), 21);
  const hours = Math.min(Math.max(Number(hoursPerDay) || 2, 1), 10);
  const focusTitle = topic || 'Your Subjects';
  const weak = weakAreas ? weakAreas.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean) : [];

  const blocks = [];
  for (let d = 0; d < days; d += 1) {
    const date = new Date(now.getTime() + d * 86400000);
    const label = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    const progress = (d + 1) / days;
    let phase;
    let tasks;

    if (progress <= 0.45) {
      phase = 'Phase 1 · Concept Building';
      const weakFocus = weak.length ? weak[d % weak.length] : `Core concept block ${d + 1}`;
      tasks = [
        `Understand **${weakFocus}** with simple explanations and one worked example (${Math.ceil(hours * 40)} min).`,
        `Summarize today's portion into **5 key bullet points** in your own words (${Math.ceil(hours * 20)} min).`,
        `Solve **3–5 basic practice questions** without looking at notes (${Math.ceil(hours * 20)} min).`,
      ];
    } else if (progress <= 0.8) {
      phase = 'Phase 2 · Active Recall & Practice';
      tasks = [
        `Do a **closed-book recall test** on everything studied so far (${Math.ceil(hours * 25)} min).`,
        `Practice **exam-style questions** on ${focusTitle} (${Math.ceil(hours * 40)} min).`,
        `Review mistakes and convert them into **flashcards** (${Math.ceil(hours * 15)} min).`,
      ];
    } else {
      phase = 'Phase 3 · Revision & Mock Exams';
      tasks = [
        `Timed **mock test / past paper section** on ${focusTitle} (${Math.ceil(hours * 45)} min).`,
        `Revise weak areas${weak.length ? ` (${weak.slice(0, 3).join(', ')})` : ''} and formula/definition sheets (${Math.ceil(hours * 25)} min).`,
        `Light recap only — no new topics, sleep on time (${Math.ceil(hours * 10)} min).`,
      ];
    }

    blocks.push(`### Day ${d + 1} · ${label}\n*${phase} — ${hours}h total*\n\n${tasks.map((t) => `- [ ] ${t}`).join('\n')}`);
  }

  return `## Personalized Study Plan\n\n**Focus:** ${focusTitle}\n\n**Target date:** ${target.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · **Daily study time:** ${hours} hours\n\n${blocks.join('\n\n')}\n\n---\n**Golden rule:** Spend at least 50% of your time *retrieving and practicing*, not just reading.\n\n*${getDemoNotice(language)}*`;
}
