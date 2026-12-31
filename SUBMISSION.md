# Hack-Mas 2026 Submission — Open Track

## Project Name
**AURORE**

## Tagline
**Intelligence Beyond Limits.**

## Track
**Open Track** — AI-powered student productivity & learning copilot

## One-Line Pitch
A premium, multilingual Microsoft Copilot-style study companion for college students that explains tough concepts simply, turns lecture PDFs into summaries, quizzes, and flashcards, organizes subjects/exams/deadlines, and remembers every conversation — securely powered by server-side Gemini.

## Problem Statement
College students juggle scattered PDFs, dozens of browser tabs, generic chatbots, flashcard apps, and separate to-do lists. Language barriers make standard AI tutors harder to use for students who think best in Hindi, Tamil, Telugu, or other Indian languages — and pasting API keys into browser tools is unsafe.

## Solution
AURORE unifies **7 core student workflows** in a polished, responsive **white / light-blue / lavender** Copilot-style dashboard with sidebar navigation, an interactive home dashboard, and server-only Gemini integration.

## Required Features Implemented
1. **AI Chatbot** — Answers **any question beyond academic subjects too** (like ChatGPT: general knowledge, coding, daily life, how-to) in **Simple English** with short sentences, everyday examples, and honest answers when live data is unavailable. 4 modes (Simple English, Step-by-Step, Exam-Ready, Socratic Hints), voice input & read-aloud, Markdown export.
2. **PDF Summarizer** — Functional PDF/TXT/MD upload with real backend text extraction, 3 summary lengths, key terms & exam tips, copy/download, and one-click quiz generation.
3. **Quiz Generator** — Two clear modes: **Quiz on Any Topic** (topic only, no PDF needed — academic or general topics) and **Quiz from PDF** (direct PDF upload right inside the Quiz page, or PDF Summarizer notes). Exact requested MCQ count (3, 5, 10, 15, 20 with automatic top-up if the model returns fewer), 3 difficulty levels, 4 options per question, instant evaluation with explanations, score summary, and full review.
4. **Study Planner** — Manages **subjects, exams (with countdowns), and assignment deadlines**, plus an AI Study Plan generator using saved planner data.
5. **Flashcards** — 3D flip revision cards with shuffle, known-card tracking, and review-again mode.
6. **Multilingual Support** — English + 8 Indian languages (Hindi, Tamil, Telugu, Bengali, Marathi, Kannada, Malayalam, Gujarati) across AI answers, summaries, quizzes, flashcards, study plans, UI labels, and speech.
7. **Chat History** — Persistent conversation storage (`localStorage`), automatic titles, full-text search, language filter, reopen, export `.md`, and delete.

## Security & Architecture Highlights
- **Zero API key exposure in frontend:** keys live only in `process.env.GEMINI_API_KEY` on Express; no browser key input, no localStorage key, no client key headers. Verified that client-sent `x-gemini-api-key` headers are ignored by the backend. `.env` is excluded via `.gitignore`.
- **Live Gemini verification:** built-in **Gemini API Integration Check** (`Settings` / top-bar status pill, `POST /api/test-connection`) runs a real Gemini request on demand and shows the exact model used, latency, and sample AI reply — proving the integration is live, not mocked. Uses fast `gemini-3.5-flash-lite` with automatic multi-model fallback.
- **Graceful fallback:** built-in offline engine for summaries, note-based MCQs, flashcards, and study plans keeps PDF/notes tools working even without a key, while topic-only chat/quiz show honest retry errors instead of fake questions.
- **Loading & error handling:** skeleton loaders, typing indicators, inline error banners with retry, toast notifications, file-size/type validation.

## Tech Stack
React (JavaScript) + Vite · Express (Node.js) · Google Gemini API · Multer · pdf-parse · React Markdown · Lucide Icons

## How to Run for Judges
```bash
npm install
Copy-Item .env.example .env   # (optional) add GEMINI_API_KEY inside .env for Live Gemini AI
npm run build
npm start
```
Open **http://localhost:3001** (or the live Render deployment URL).
