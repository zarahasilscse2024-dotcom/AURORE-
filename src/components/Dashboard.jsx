import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Globe2,
  Layers,
  MessageSquareText,
  Send,
  Sparkles,
} from 'lucide-react';
import { AuroraMark } from './Logo.jsx';
import { HERO_SUBTITLES, getLanguageMeta } from '../data/languages.js';

const EXACT_WELCOME =
  "Hello, Student! I'm AURORE, your intelligent study companion. What would you like to learn today?";

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target - today) / 86400000);
}

function formatCountdown(diff) {
  if (diff === null) return 'No date';
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  return `in ${diff} days`;
}

export default function Dashboard({
  profile,
  planner,
  conversations,
  language,
  onNavigate,
  onQuickAsk,
  onOpenConversation,
  onToggleTask,
  onOpenSettings,
}) {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState('simple');
  const langMeta = getLanguageMeta(language);

  const sortedExams = [...(planner.exams || [])]
    .filter((e) => daysUntil(e.examDate) >= 0)
    .sort((a, b) => (a.examDate || '').localeCompare(b.examDate || ''));

  const pendingTasks = [...(planner.tasks || [])]
    .filter((t) => !t.done)
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

  const recentChats = [...conversations]
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 3);

  const quickTools = [
    { id: 'chat', icon: MessageSquareText, title: 'AI Chatbot', desc: 'Simple explanations for complex college topics in your language.', color: 'blue' },
    { id: 'pdf', icon: FileText, title: 'PDF Summarizer', desc: 'Turn 50-page lecture PDFs into crisp summaries & key terms.', color: 'lavender' },
    { id: 'quiz', icon: BrainCircuit, title: 'Quiz Generator', desc: 'Instant MCQs from any topic or notes, scored with explanations.', color: 'violet' },
    { id: 'flashcards', icon: Layers, title: 'Flashcards', desc: 'Flip-card active recall decks to memorize faster and retain longer.', color: 'sky' },
    { id: 'planner', icon: CalendarClock, title: 'Study Planner', desc: 'Organize subjects, exams, and assignment deadlines in one place.', color: 'mint' },
    { id: 'multilingual', icon: Globe2, title: 'Multilingual Support', desc: 'Learn in English, Hindi, Tamil, Telugu, Bengali, Marathi & more.', color: 'indigo' },
  ];

  return (
    <div className="page-stack">
      <section className="copilot-hero">
        <div className="hero-orb hero-orb-blue" />
        <div className="hero-orb hero-orb-lavender" />

        <div className="hero-inner">
          <div className="hero-tagline-pill">
            <Sparkles size={14} /> AURORE · Intelligence Beyond Limits.
          </div>

          <div className="hero-avatar-wrap">
            <AuroraMark size={68} idSuffix="hero" />
          </div>

          <h2 className="welcome-heading" data-testid="welcome-message">
            {EXACT_WELCOME}
          </h2>

          <p className="hero-subtext">{HERO_SUBTITLES[language] || HERO_SUBTITLES.en}</p>
          {profile.course && (
            <span className="course-pill">Personalized for {profile.course}</span>
          )}

          <form
            className="copilot-composer"
            onSubmit={(e) => {
              e.preventDefault();
              if (prompt.trim()) {
                onQuickAsk({ text: prompt.trim(), mode });
                setPrompt('');
              }
            }}
          >
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (prompt.trim()) {
                    onQuickAsk({ text: prompt.trim(), mode });
                    setPrompt('');
                  }
                }
              }}
              placeholder={`Ask in ${langMeta.label} — e.g., Explain the second law of thermodynamics simply…`}
            />
            <div className="composer-bottom-row">
              <div className="composer-mode-pills">
                {[
                  { id: 'simple', label: 'Simple' },
                  { id: 'detailed', label: 'Step-by-Step' },
                  { id: 'exam', label: 'Exam-Ready' },
                ].map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    className={`mini-pill ${mode === m.id ? 'active' : ''}`}
                    onClick={() => setMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
                <span className="lang-indicator">
                  <Globe2 size={13} /> {langMeta.native}
                </span>
              </div>
              <button type="submit" className="btn btn-primary" disabled={!prompt.trim()}>
                Ask AURORE <Send size={15} />
              </button>
            </div>
          </form>

          <div className="hero-suggestion-chips">
            {[
              'Explain recursion like I am a first-year student',
              'Summarize my lecture PDF into exam points',
              'Quiz me on SQL joins',
            ].map((q) => (
              <button
                key={q}
                className="soft-chip"
                onClick={() =>
                  q.startsWith('Summarize')
                    ? onNavigate('pdf')
                    : q.startsWith('Quiz')
                      ? onNavigate('quiz')
                      : onQuickAsk({ text: q, mode: 'simple' })
                }
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="stats-strip">
        <div className="stat-card">
          <BookOpen size={20} className="stat-icon blue" />
          <div>
            <strong>{(planner.subjects || []).length}</strong>
            <span>Active Subjects</span>
          </div>
        </div>
        <div className="stat-card">
          <CalendarClock size={20} className="stat-icon lavender" />
          <div>
            <strong>{sortedExams.length}</strong>
            <span>Upcoming Exams</span>
          </div>
        </div>
        <div className="stat-card">
          <Clock size={20} className="stat-icon violet" />
          <div>
            <strong>{pendingTasks.length}</strong>
            <span>Pending Deadlines</span>
          </div>
        </div>
        <div className="stat-card">
          <MessageSquareText size={20} className="stat-icon sky" />
          <div>
            <strong>{conversations.length}</strong>
            <span>Saved Conversations</span>
          </div>
        </div>
      </div>

      <section>
        <div className="section-heading-row">
          <h3>Everything you need, in one copilot</h3>
          <span className="muted small-text">Designed for college students</span>
        </div>
        <div className="tools-grid">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                className="tool-card"
                onClick={() => (tool.id === 'multilingual' ? onOpenSettings() : onNavigate(tool.id))}
              >
                <div className="tool-card-top">
                  <span className={`tool-icon tile-${tool.color}`}>
                    <Icon size={22} />
                  </span>
                  <ArrowRight size={17} className="tool-arrow" />
                </div>
                <h4>{tool.title}</h4>
                <p>{tool.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="dashboard-widgets-grid">
        <div className="card widget-card">
          <div className="card-header-row">
            <h4>Upcoming Exams</h4>
            <button className="link-btn" onClick={() => onNavigate('planner')}>
              View all <ArrowRight size={14} />
            </button>
          </div>
          {sortedExams.length === 0 ? (
            <p className="muted small-text empty-pad">No upcoming exams. Add your exam timetable in Study Planner.</p>
          ) : (
            <div className="widget-list">
              {sortedExams.slice(0, 3).map((exam) => {
                const diff = daysUntil(exam.examDate);
                return (
                  <div key={exam.id} className="widget-item">
                    <div className="widget-item-left">
                      <strong>{exam.title}</strong>
                      <span>{exam.subject}</span>
                    </div>
                    <span className={`countdown-pill ${diff <= 3 ? 'urgent' : diff <= 7 ? 'soon' : 'calm'}`}>
                      {formatCountdown(diff)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card widget-card">
          <div className="card-header-row">
            <h4>Next Deadlines</h4>
            <button className="link-btn" onClick={() => onNavigate('planner')}>
              Planner <ArrowRight size={14} />
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <div className="widget-all-done">
              <CheckCircle2 size={22} /> All tasks completed!
            </div>
          ) : (
            <div className="widget-list">
              {pendingTasks.slice(0, 3).map((task) => (
                <div key={task.id} className="widget-item">
                  <button
                    className="task-check"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`Complete ${task.title}`}
                  >
                    <Circle size={19} />
                  </button>
                  <div className="widget-item-left">
                    <strong>{task.title}</strong>
                    <span>
                      {task.subject} · Due {formatCountdown(daysUntil(task.dueDate))}
                    </span>
                  </div>
                  <span className={`priority-dot priority-${task.priority}`} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card widget-card">
          <div className="card-header-row">
            <h4>Recent Conversations</h4>
            <button className="link-btn" onClick={() => onNavigate('history')}>
              History <ArrowRight size={14} />
            </button>
          </div>
          {recentChats.length === 0 ? (
            <div className="recent-empty">
              <p className="muted small-text">Start asking questions and your chats will be saved here automatically.</p>
              <button className="btn btn-small btn-soft" onClick={() => onNavigate('chat')}>
                Open AI Chatbot
              </button>
            </div>
          ) : (
            <div className="widget-list">
              {recentChats.map((conv) => (
                <button key={conv.id} className="widget-item clickable" onClick={() => onOpenConversation(conv.id)}>
                  <div className="widget-item-left">
                    <strong>{conv.title}</strong>
                    <span>{conv.messages?.length || 0} messages</span>
                  </div>
                  <ArrowRight size={15} className="muted" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
