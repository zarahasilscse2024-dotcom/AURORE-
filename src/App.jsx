import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  FileText,
  Globe2,
  GraduationCap,
  History,
  LayoutDashboard,
  Layers,
  Menu,
  MessageSquareText,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { AuroraMark } from './components/Logo.jsx';
import Dashboard from './components/Dashboard.jsx';
import ChatBot from './components/ChatBot.jsx';
import PdfSummarizer from './components/PdfSummarizer.jsx';
import QuizGenerator from './components/QuizGenerator.jsx';
import Flashcards from './components/Flashcards.jsx';
import StudyPlanner from './components/StudyPlanner.jsx';
import ChatHistory from './components/ChatHistory.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import { LANGUAGES, NAV_LABELS, getLanguageMeta } from './data/languages.js';
import { fetchHealth } from './api.js';

const STORAGE_KEYS = {
  conversations: 'aurore_conversations_v2',
  activeConversation: 'aurore_active_chat_v2',
  planner: 'aurore_planner_v2',
  profile: 'aurore_profile_v2',
  language: 'aurore_language',
  notesText: 'aurore_notes_text',
  notesSubject: 'aurore_notes_subject',
};

function toLocalDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildDefaultPlanner() {
  return {
    subjects: [
      { id: 'sub-cs301', name: 'Data Structures & Algorithms', code: 'CS301', credits: 4, color: 'blue' },
      { id: 'sub-cs305', name: 'Database Management Systems', code: 'CS305', credits: 4, color: 'lavender' },
      { id: 'sub-cs309', name: 'Operating Systems', code: 'CS309', credits: 3, color: 'sky' },
      { id: 'sub-ma201', name: 'Engineering Mathematics', code: 'MA201', credits: 3, color: 'mint' },
    ],
    exams: [
      { id: 'ex-dbms', title: 'DBMS Mid-Semester Exam', subject: 'Database Management Systems', examDate: toLocalDateString(5), notes: 'ER modeling, SQL Joins, Normalization up to BCNF' },
      { id: 'ex-os', title: 'Operating Systems Quiz', subject: 'Operating Systems', examDate: toLocalDateString(9), notes: 'Process scheduling, Deadlocks, Memory management' },
      { id: 'ex-dsa', title: 'DSA Lab Internal', subject: 'Data Structures & Algorithms', examDate: toLocalDateString(14), notes: 'Trees, Graph traversals, Dynamic Programming' },
    ],
    tasks: [
      { id: 't-1', title: 'Submit SQL Joins assignment', subject: 'Database Management Systems', dueDate: toLocalDateString(2), priority: 'high', done: false },
      { id: 't-2', title: 'Revise Banker’s Algorithm notes', subject: 'Operating Systems', dueDate: toLocalDateString(3), priority: 'medium', done: false },
      { id: 't-3', title: 'Practice 20 recursion problems', subject: 'Data Structures & Algorithms', dueDate: toLocalDateString(4), priority: 'medium', done: false },
      { id: 't-4', title: 'Solve matrices worksheet', subject: 'Engineering Mathematics', dueDate: toLocalDateString(6), priority: 'low', done: false },
    ],
  };
}

function loadStored(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveStored(key, value) {
  try {
    window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    // Storage quota or private-mode restrictions — app continues working in memory.
  }
}

function uid(prefix = 'c') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const PAGE_META = {
  dashboard: { subtitle: 'Your personalized overview for smarter, calmer studying.' },
  chat: { subtitle: 'Clear, step-by-step academic explanations in your preferred language.' },
  pdf: { subtitle: 'Upload lecture PDFs and turn them into crisp, exam-ready summaries.' },
  quiz: { subtitle: 'Practice MCQs with instant scoring and clear explanations.' },
  flashcards: { subtitle: 'Flip-card active recall to memorize key concepts faster.' },
  planner: { subtitle: 'Organize subjects, exam dates, and assignment deadlines in one place.' },
  history: { subtitle: 'Search, reopen, export, and manage all your saved conversations.' },
};

const NAV_ITEMS = [
  { id: 'dashboard', icon: LayoutDashboard, fallback: 'Dashboard' },
  { id: 'chat', icon: MessageSquareText, fallback: 'AI Chatbot' },
  { id: 'pdf', icon: FileText, fallback: 'PDF Summarizer' },
  { id: 'quiz', icon: BrainCircuit, fallback: 'Quiz Generator' },
  { id: 'flashcards', icon: Layers, fallback: 'Flashcards' },
  { id: 'planner', icon: CalendarClock, fallback: 'Study Planner' },
  { id: 'history', icon: History, fallback: 'Chat History' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [language, setLanguageState] = useState(() => {
    try {
      // One-time reset to English so answers open in simple English by default.
      const flag = 'aurore_simple_english_default_v1';
      if (!window.localStorage.getItem(flag)) {
        window.localStorage.setItem(flag, '1');
        window.localStorage.setItem(STORAGE_KEYS.language, 'en');
        return 'en';
      }
    } catch {
      // ignore storage restrictions
    }
    const saved = loadStored(STORAGE_KEYS.language, 'en');
    return LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });

  const [profile, setProfile] = useState(() => ({
    name: '',
    course: 'B.Tech CSE · Semester 4',
    ...loadStored(STORAGE_KEYS.profile, {}),
  }));

  const [conversations, setConversations] = useState(() => {
    const saved = loadStored(STORAGE_KEYS.conversations, []);
    return Array.isArray(saved) ? saved.filter((c) => c && c.id && Array.isArray(c.messages)) : [];
  });

  const [activeConversationId, setActiveConversationId] = useState(() =>
    loadStored(STORAGE_KEYS.activeConversation, '')
  );

  const [planner, setPlanner] = useState(() => {
    const saved = loadStored(STORAGE_KEYS.planner, null);
    if (saved && Array.isArray(saved.subjects) && Array.isArray(saved.exams) && Array.isArray(saved.tasks)) {
      return saved;
    }
    return buildDefaultPlanner();
  });

  const [notesText, setNotesText] = useState(() => loadStored(STORAGE_KEYS.notesText, ''));
  const [notesSubject, setNotesSubject] = useState(() => loadStored(STORAGE_KEYS.notesSubject, ''));
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const [quizSeed, setQuizSeed] = useState('');
  const [health, setHealth] = useState({ aiConfigured: false, model: 'gemini-3.5-flash-lite' });
  const [toasts, setToasts] = useState([]);

  // Ensure legacy browser-stored keys from v1 are purged — keys live on the server only.
  useEffect(() => {
    try {
      window.localStorage.removeItem('aurore_gemini_key');
      window.localStorage.removeItem('aurore_gemini_model');
      window.localStorage.removeItem('aurore_api_key');
    } catch {
      // ignore storage errors
    }
  }, []);

  // Persist state
  useEffect(() => {
    const trimmed = conversations.slice(0, 50).map((c) => ({ ...c, messages: (c.messages || []).slice(-80) }));
    saveStored(STORAGE_KEYS.conversations, trimmed);
  }, [conversations]);

  useEffect(() => saveStored(STORAGE_KEYS.activeConversation, activeConversationId || ''), [activeConversationId]);
  useEffect(() => saveStored(STORAGE_KEYS.planner, planner), [planner]);
  useEffect(() => saveStored(STORAGE_KEYS.profile, profile), [profile]);
  useEffect(() => {
    saveStored(STORAGE_KEYS.language, language);
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => saveStored(STORAGE_KEYS.notesText, notesText), [notesText]);
  useEffect(() => saveStored(STORAGE_KEYS.notesSubject, notesSubject), [notesSubject]);

  // Check server AI status on startup
  useEffect(() => {
    let cancelled = false;
    fetchHealth()
      .then((data) => {
        if (!cancelled) setHealth({ aiConfigured: Boolean(data.aiConfigured), model: data.model || 'gemini-3.5-flash-lite' });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Escape closes modal / mobile drawer
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setSidebarOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      if (!message) return;
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message: String(message), type }]);
      setTimeout(() => dismissToast(id), type === 'warning' ? 6500 : 4000);
    },
    [dismissToast]
  );

  const navigate = useCallback((tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLanguageChange = useCallback(
    (code) => {
      setLanguageState(code);
      showToast(`Language set to ${getLanguageMeta(code).native}`);
    },
    [showToast]
  );

  const handleSaveProfile = useCallback(
    (nextProfile) => {
      setProfile(nextProfile);
      showToast('Profile preferences saved');
    },
    [showToast]
  );

  const createConversation = useCallback(
    (initial = {}) => {
      const id = uid('conv');
      const now = Date.now();
      const newConv = {
        id,
        title: initial.title || 'New conversation',
        language: initial.language || language,
        subject: initial.subject || '',
        messages: [],
        createdAt: now,
        updatedAt: now,
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(id);
      return id;
    },
    [language]
  );

  const appendMessages = useCallback(
    (convId, newMessages) => {
      if (!convId || !Array.isArray(newMessages) || !newMessages.length) return;
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          const firstUser = newMessages.find((m) => m.role === 'user');
          let title = c.title;
          if (title === 'New conversation' && firstUser) {
            const clean = firstUser.content.replace(/\s+/g, ' ').trim();
            title = clean.length > 56 ? `${clean.slice(0, 56)}…` : clean;
          }
          return {
            ...c,
            title,
            messages: [...(c.messages || []), ...newMessages],
            updatedAt: Date.now(),
          };
        })
      );
    },
    []
  );

  const deleteConversation = useCallback(
    (convId) => {
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      setActiveConversationId((curr) => (curr === convId ? '' : curr));
      showToast('Conversation deleted');
    },
    [showToast]
  );

  const selectConversation = useCallback((convId) => {
    setActiveConversationId(convId);
  }, []);

  const openConversationInChat = useCallback(
    (convId) => {
      setActiveConversationId(convId);
      navigate('chat');
    },
    [navigate]
  );

  const startFreshChat = useCallback(() => {
    const id = createConversation({ language });
    setPendingPrompt(null);
    setActiveConversationId(id);
    navigate('chat');
  }, [createConversation, language, navigate]);

  const handleQuickAsk = useCallback(
    ({ text, mode = 'simple' }) => {
      const clean = String(text || '').trim();
      if (!clean) return;
      const shortTitle = clean.length > 56 ? `${clean.slice(0, 56)}…` : clean;
      const convId = createConversation({ title: shortTitle, language });
      setActiveConversationId(convId);
      setPendingPrompt({
        id: uid('prompt'),
        text: clean,
        mode,
        language,
        conversationId: convId,
      });
      navigate('chat');
    },
    [createConversation, language, navigate]
  );

  const handleToggleTask = useCallback((taskId) => {
    setPlanner((prev) => ({
      ...prev,
      tasks: (prev.tasks || []).map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    }));
  }, []);

  const consumeSeed = useCallback(() => setQuizSeed(''), []);
  const consumePendingPrompt = useCallback(() => setPendingPrompt(null), []);

  const handleSendToQuiz = useCallback(
    (subjectFromNotes) => {
      setQuizSeed(subjectFromNotes || 'Uploaded Lecture Notes');
      navigate('quiz');
      showToast('Topic loaded — click “Generate Quiz” to start!');
    },
    [navigate, showToast]
  );

  const aiActive = health.aiConfigured;
  const labels = NAV_LABELS[language] || NAV_LABELS.en;

  const sortedConversations = useMemo(
    () => [...conversations].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
    [conversations]
  );

  const avatarInitial = profile.name?.trim() ? profile.name.trim()[0].toUpperCase() : 'S';
  const currentLabel = labels[activeTab] || labels.dashboard;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <AuroraMark size={42} idSuffix="sidebar" />
          <div className="brand-text">
            <h1 className="brand-name">AURORE</h1>
            <span className="brand-tagline">Intelligence Beyond Limits.</span>
          </div>
          <button
            className="icon-btn sidebar-close-mobile"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => navigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={19} className="nav-icon" />
                <span className="nav-label">{labels[item.id] || item.fallback}</span>
                {item.id === 'history' && conversations.length > 0 && (
                  <span className="nav-badge">{conversations.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-recent">
          <div className="sidebar-recent-head">
            <span>Saved Chats</span>
            <button className="sidebar-mini-new" onClick={startFreshChat} title="Start a new chat">
              <Plus size={13} /> New
            </button>
          </div>
          {sortedConversations.length === 0 ? (
            <p className="sidebar-recent-empty">Your conversations will appear here automatically.</p>
          ) : (
            sortedConversations.slice(0, 4).map((conv) => (
              <button
                key={conv.id}
                className={`sidebar-recent-item ${activeTab === 'chat' && activeConversationId === conv.id ? 'selected' : ''}`}
                onClick={() => openConversationInChat(conv.id)}
                title={conv.title}
              >
                <MessageSquareText size={14} />
                <span>{conv.title}</span>
              </button>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <button className="sidebar-ai-card" onClick={() => setSettingsOpen(true)}>
            <span className={`status-dot ${aiActive ? 'online' : 'demo'}`} />
            <div className="sidebar-ai-info">
              <strong>{aiActive ? 'Gemini AI Connected' : 'Demo Engine Mode'}</strong>
              <span>{aiActive ? health.model : 'Configure server .env key'}</span>
            </div>
            <Settings size={15} className="muted" />
          </button>
          <div className="sidebar-foot-note">
            <GraduationCap size={14} /> Made for college students
          </div>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-btn hamburger-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={22} />
            </button>
            <div className="topbar-titles">
              <h2 className="page-title">{currentLabel}</h2>
              <p className="page-subtitle">{PAGE_META[activeTab]?.subtitle}</p>
            </div>
          </div>

          <div className="topbar-right">
            <label className="topbar-lang-select" title="Preferred AI response language">
              <Globe2 size={15} />
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                aria-label="Select language"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </label>

            <button
              className={`ai-status-pill ${aiActive ? 'live' : 'demo'}`}
              onClick={() => setSettingsOpen(true)}
              title="Click to test if your Gemini API is connected (live check)"
            >
              <span className={`status-dot ${aiActive ? 'online' : 'demo'}`} />
              <span className="ai-status-text">{aiActive ? 'Gemini AI' : 'Demo Mode'}</span>
            </button>

            <button
              className="icon-btn topbar-settings-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              title="Settings & Preferences"
            >
              <Settings size={19} />
            </button>

            <button
              className="avatar-btn"
              onClick={() => setSettingsOpen(true)}
              title={profile.name ? `${profile.name} — Profile` : 'Student Profile'}
              aria-label="Open student profile"
            >
              {avatarInitial}
            </button>
          </div>
        </header>

        <main className={`page-content ${activeTab === 'chat' ? 'chat-page-content' : ''}`}>
          {activeTab === 'dashboard' && (
            <Dashboard
              profile={profile}
              planner={planner}
              conversations={conversations}
              language={language}
              onNavigate={navigate}
              onQuickAsk={handleQuickAsk}
              onOpenConversation={openConversationInChat}
              onToggleTask={handleToggleTask}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {activeTab === 'chat' && (
            <ChatBot
              conversations={conversations}
              activeConversationId={activeConversationId}
              onSelectConversation={selectConversation}
              onCreateConversation={createConversation}
              onAppendMessages={appendMessages}
              onDeleteConversation={deleteConversation}
              language={language}
              onLanguageChange={handleLanguageChange}
              notesText={notesText}
              pendingPrompt={pendingPrompt}
              onConsumePendingPrompt={consumePendingPrompt}
              onOpenFullHistory={() => navigate('history')}
              showToast={showToast}
            />
          )}

          {activeTab === 'pdf' && (
            <PdfSummarizer
              notesText={notesText}
              setNotesText={setNotesText}
              subject={notesSubject}
              setSubject={setNotesSubject}
              language={language}
              onSendToQuiz={handleSendToQuiz}
              showToast={showToast}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizGenerator
              notesText={notesText}
              onNotesUpdate={setNotesText}
              seedTopic={quizSeed}
              onConsumeSeed={consumeSeed}
              language={language}
              showToast={showToast}
            />
          )}

          {activeTab === 'flashcards' && (
            <Flashcards notesText={notesText} language={language} showToast={showToast} />
          )}

          {activeTab === 'planner' && (
            <StudyPlanner planner={planner} setPlanner={setPlanner} language={language} showToast={showToast} />
          )}

          {activeTab === 'history' && (
            <ChatHistory
              conversations={conversations}
              onOpenConversation={openConversationInChat}
              onDeleteConversation={deleteConversation}
              onStartNewChat={startFreshChat}
            />
          )}
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={profile}
        onSaveProfile={handleSaveProfile}
        language={language}
        onLanguageChange={handleLanguageChange}
        aiActive={aiActive}
        modelName={health.model}
      />

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast toast-${t.type}`}>
              {t.type === 'warning' ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
              <span>{t.message}</span>
              <button className="icon-btn" onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
