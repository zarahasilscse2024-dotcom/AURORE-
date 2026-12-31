# AURORE — Intelligence Beyond Limits.

> Built for **Hack-Mas 2026** (jsmyn.labs) · Open Track

**AURORE** is a premium AI copilot for college students — designed like a modern Microsoft Copilot experience in a clean **white, light-blue, and lavender** interface. It brings seven essential study tools into one responsive web app (laptop + mobile), powered by **Google Gemini on a secure backend** with a built-in offline demo engine so it always works.

---

## ✨ The 7 Core Features

| # | Feature | Details |
|---|---|---|
| 1 | **AI Chatbot** | ChatGPT-style assistant that answers **anything** (not just academic subjects) in **Simple English**, using available knowledge and context, and being honest when it lacks live/real-time data. Four modes: **Simple English**, **Step-by-Step**, **Exam-Ready**, and **Socratic Hints**. Voice typing, read-aloud, copy, Markdown export, and optional notes context. |
| 2 | **PDF Summarizer** | Drag-and-drop **PDF, TXT, or Markdown** files (up to 10 MB) with real backend PDF text extraction and page counts. Three summary lengths (**Quick**, **Balanced**, **Detailed**) with key terms, exam tips, copy/export `.md`, and one-click handoff to Quiz Generator. |
| 3 | **Quiz Generator** | Two modes: **Quiz on Any Topic** (no PDF needed — academic or general topics like cricket, history, coding) or **Quiz from PDF** (upload a PDF right inside Quiz Studio or reuse PDF Summarizer notes). Generates the **exact requested number of MCQs** (3, 5, 10, 15, or 20; Easy/Medium/Hard) with answer evaluation, explanations, progress bar, and full score review. |
| 4 | **Study Planner** | Organize **Subjects** (credits, course codes, color tags), **Exams** (timetable + live countdown pills), and **Deadlines & Tasks** (priority + filters), plus an **AI Study Plan Generator** that factors in your saved subjects, exam dates, and pending deadlines. |
| 5 | **Flashcards** | Interactive **3D flip flashcards** for active recall with shuffle, deck progress dots, *Got It* / *Review Again* tracking, and mastered-card counter. |
| 6 | **Multilingual Support** | Full support for **9 languages**: English, Hindi (हिन्दी), Tamil (தமிழ்), Telugu (తెలుగు), Bengali (বাংলা), Marathi (मराठी), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), and Gujarati (ગુજરાતી). AI answers, summaries, quizzes, flashcards, and study plans follow the chosen language, plus localized navigation, voice input, and read-aloud. |
| 7 | **Chat History** | Every conversation is **saved automatically** and persists across browser reloads. Search by keyword, filter by language, reopen past chats, export as `.md`, or delete. |

---

## 🔒 API Key Security (Server-Only)

AURORE is built with strict **zero key exposure in the frontend**:

- `GEMINI_API_KEY` is read **exclusively on the Express server** (`process.env.GEMINI_API_KEY`).
- The React frontend **never** asks for, stores, or transmits an API key. There is no browser key input, no `localStorage` key, and no client key header.
- The backend ignores any API-key headers sent by clients.
- Keys are never returned in `/api/health` or error messages.
- `.env` is gitignored so your key is never committed to GitHub.

---

## 🚀 Run Locally

### Prerequisites
- **Node.js 20+** (tested on Node 24)
- **npm**

### 1. Install dependencies
```bash
npm install
```

### 2. (Recommended) Connect your free Gemini API key on the server
Get a free key from **Google AI Studio**: https://aistudio.google.com/apikey

```bash
# Windows PowerShell:
Copy-Item .env.example .env

# macOS / Linux:
cp .env.example .env
```

Open `.env` in a text editor and add your key:
```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3001
```

Restart the server after editing `.env`. The sidebar and top bar status pill will turn green (**Gemini AI Connected**) and `/api/health` will report `aiConfigured: true`.

**Verify your API live:** click the green **Gemini AI** pill in the top-right bar (or open Settings). The **Gemini API Integration Check** runs a real request to Google Gemini (`POST /api/test-connection`) and confirms `Yes! Your Gemini API is integrated and working.` with the exact model and response time. Chat answers are explained in **Simple English** by default (college-friendly words, short sentences, no greetings).

> **No key yet?** AURORE still runs immediately in **Demo Mode** with PDF text extraction, extractive summaries, note-based cloze MCQs, flashcards, study plans, chat history, and all planner features — and shows a clear notice explaining how to enable Gemini.

### 3. Production mode (one server for API + frontend)
```bash
npm run build
npm start
```
Open **http://localhost:3001**.

### 4. Development mode (hot reload)
```bash
npm run dev
```
Opens Vite on **http://localhost:5173** (proxies `/api` requests to Express on port 3001).

---

## 🤝 Share with Friends (without exposing your API key)

1. **Never send your `.env` file** (and never paste your key into chat/source code). `.env` holds your private `GEMINI_API_KEY` and is excluded by `.gitignore`.
2. Share only the clean source ZIP (`AURORE-share-with-friends.zip`) — it contains `.env.example` (blank key), `.gitignore`, `src/`, `server/`, and configs, with **no `.env`, no `.git` history, and no `node_modules`**.
3. Each friend **opens the extracted folder that directly contains `package.json`** in VS Code (`File → Open Folder`), then opens a terminal (`Ctrl + `` ` ``) and checks `dir` shows `package.json` and `.env.example`. (Do **not** run these in your home folder like `C:\Users\...`!) Then runs:
   ```bash
   npm install
   # Windows PowerShell: Copy-Item .env.example .env   (macOS/Linux: cp .env.example .env)
   # Paste their OWN free Gemini key inside .env (get one at https://aistudio.google.com/apikey)
   npm run build
   npm start
   ```
   Open **http://localhost:3001**.
4. To push to **their own GitHub**, they run `git init`, `git add .`, `git commit -m "Initial commit"`, create an empty repo on their GitHub, and `git push`. Because `.gitignore` blocks `.env`, `git status` and `git add .` will never include the key.

---

## 🌐 Deploy to Render (Free)

1. Push this repository to **GitHub** (`.env` is gitignored — never commit it).
2. Go to https://render.com → **New +** → **Web Service** → connect your GitHub repo.
3. Render automatically reads `render.yaml`:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. In **Environment Variables**, add:
   - `GEMINI_API_KEY` = your Gemini key (kept secret on Render's servers)
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
5. Deploy — your live AURORE URL will serve both the React frontend and Express API.

---

## 🛠️ Tech Stack

- **Frontend:** React 18, JavaScript (JSX), Vite, Lucide React icons, React Markdown + GFM
- **Backend:** Node.js, Express, Multer (in-memory file uploads), pdf-parse (PDF text extraction), dotenv
- **AI:** Google Gemini API via server-side REST calls (`server/ai.js`) with model fallback and safe JSON parsing
- **Fonts:** Plus Jakarta Sans, Space Grotesk, Noto Sans + Devanagari / Tamil scripts
