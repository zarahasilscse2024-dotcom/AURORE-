import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Compass,
  Copy,
  Download,
  Globe2,
  GraduationCap,
  History,
  Layers,
  Lightbulb,
  Loader2,
  Mic,
  Paperclip,
  Plus,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { apiPost } from '../api.js';
import MarkdownContent from './MarkdownContent.jsx';
import { AuroraMark } from './Logo.jsx';
import { CHAT_PLACEHOLDERS, LANGUAGES, getLanguageMeta } from '../data/languages.js';
import { SUGGESTION_CARDS } from '../data/samples.js';

const MODES = [
  { id: 'simple', label: 'Simple English', icon: Lightbulb },
  { id: 'detailed', label: 'Step-by-Step', icon: Layers },
  { id: 'exam', label: 'Exam-Ready', icon: GraduationCap },
  { id: 'socratic', label: 'Socratic Hints', icon: Compass },
];

function speakText(text, langCode) {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const clean = text
    .replace(/[#*`_>]/g, '')
    .replace(/\|/g, ', ')
    .slice(0, 2500);
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = getLanguageMeta(langCode).speech;
  utterance.rate = 1.0;
  window.speechSynthesis.speak(utterance);
  return true;
}

export default function ChatBot({
  conversations,
  activeConversationId,
  onSelectConversation,
  onCreateConversation,
  onAppendMessages,
  onDeleteConversation,
  language,
  onLanguageChange,
  notesText,
  pendingPrompt,
  onConsumePendingPrompt,
  onOpenFullHistory,
  showToast,
}) {
  const [mode, setMode] = useState('simple');
  const [subject, setSubject] = useState('');
  const [useNotes, setUseNotes] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recentOpen, setRecentOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);

  const loadingRef = useRef(false);
  const handledPromptIds = useRef(new Set());
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);
  const lastFailedRef = useRef(null);

  const activeConversation = conversations.find((c) => c.id === activeConversationId) || null;
  const messages = activeConversation?.messages || [];
  const langMeta = getLanguageMeta(language);

  const recentChats = [...conversations]
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 6);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  async function performRequest({ convId, text, useMode, useLang, prevMessages }) {
    loadingRef.current = true;
    setLoading(true);
    setError('');

    try {
      const data = await apiPost('ask', {
        message: text,
        mode: useMode,
        subject,
        language: useLang,
        notesContext: useNotes ? notesText : '',
        history: prevMessages.slice(-6),
      });
      onAppendMessages(convId, [
        { role: 'assistant', content: data.output, source: data.source, createdAt: Date.now() },
      ]);
      if (data.warning) showToast(data.warning, 'warning');
    } catch (err) {
      lastFailedRef.current = { convId, text, useMode, useLang, prevMessages };
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  async function handleSend(textOverride, overrides = {}) {
    const text = String(textOverride ?? input).trim();
    if (!text || loadingRef.current) return;

    const useMode = overrides.mode || mode;
    const useLang = overrides.language || language;

    let convId = overrides.conversationId || activeConversationId;
    let convExists = conversations.some((c) => c.id === convId);
    if (!convId || !convExists) {
      convId = onCreateConversation({ language: useLang, subject });
      convExists = true;
    }

    const prevMessages = conversations.find((c) => c.id === convId)?.messages || [];
    setInput('');
    onAppendMessages(convId, [{ role: 'user', content: text, createdAt: Date.now() }]);
    await performRequest({ convId, text, useMode, useLang, prevMessages });
  }

  useEffect(() => {
    if (pendingPrompt && !handledPromptIds.current.has(pendingPrompt.id)) {
      handledPromptIds.current.add(pendingPrompt.id);
      const p = pendingPrompt;
      onConsumePendingPrompt();
      handleSend(p.text, {
        mode: p.mode,
        language: p.language,
        conversationId: p.conversationId,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  function startNewChat() {
    if (activeConversation && messages.length === 0) {
      setInput('');
      setError('');
      return;
    }
    onCreateConversation({ language, subject });
    setError('');
    setInput('');
    setRecentOpen(false);
  }

  function exportChat() {
    if (!messages.length) return;
    const content =
      `# ${activeConversation?.title || 'AURORE Conversation'}\n\n` +
      messages.map((m) => `## ${m.role === 'user' ? 'Student' : 'AURORE'}\n\n${m.content}\n`).join('\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeConversation?.title || 'aurore-chat').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSpeak(msg, idx) {
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    if (speakText(msg.content, activeConversation?.language || language)) {
      setSpeakingIdx(idx);
      setTimeout(() => setSpeakingIdx(null), 25000);
    } else {
      showToast('Text-to-speech is not supported in this browser.', 'warning');
    }
  }

  function toggleMic() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Voice typing is not supported in this browser. Try Chrome or Edge.', 'warning');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = langMeta.speech;
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => {
      setListening(false);
      showToast('Microphone could not hear you. Check browser mic permission.', 'warning');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  return (
    <div className="chatbot-page">
      <div className="chat-toolbar card">
        <div className="chat-toolbar-left">
          <button className="btn btn-soft btn-small" onClick={startNewChat}>
            <Plus size={15} /> New Chat
          </button>

          <div className="dropdown-wrap">
            <button className="btn btn-ghost btn-small" onClick={() => setRecentOpen((o) => !o)}>
              <History size={15} /> Recent Chats
            </button>
            {recentOpen && (
              <div className="dropdown-menu">
                {recentChats.length === 0 ? (
                  <p className="muted small-text dropdown-empty">No saved conversations yet.</p>
                ) : (
                  recentChats.map((c) => (
                    <button
                      key={c.id}
                      className={`dropdown-item ${c.id === activeConversationId ? 'selected' : ''}`}
                      onClick={() => {
                        onSelectConversation(c.id);
                        setRecentOpen(false);
                      }}
                    >
                      <span className="dropdown-item-title">{c.title}</span>
                      <span className="dropdown-item-meta">{c.messages?.length || 0} msgs</span>
                    </button>
                  ))
                )}
                <div className="dropdown-footer">
                  <button
                    className="link-btn"
                    onClick={() => {
                      setRecentOpen(false);
                      onOpenFullHistory();
                    }}
                  >
                    View full chat history →
                  </button>
                </div>
              </div>
            )}
          </div>

          {activeConversation && messages.length > 0 && (
            <button className="btn btn-ghost btn-small export-hide-mobile" onClick={exportChat}>
              <Download size={15} /> Export
            </button>
          )}
        </div>

        <div className="chat-toolbar-right">
          <label className="inline-select-pill">
            <Globe2 size={15} />
            <select value={language} onChange={(e) => onLanguageChange(e.target.value)} aria-label="Chat response language">
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="card chat-main-card">
        <div className="mode-bar">
          {MODES.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                className={`mode-chip ${mode === m.id ? 'active' : ''}`}
                onClick={() => setMode(m.id)}
              >
                <Icon size={15} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <div className="context-bar">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (optional): e.g., Physics, DBMS, Economics"
            className="subject-input"
          />
          {notesText.trim() && (
            <label className="checkbox-label">
              <input type="checkbox" checked={useNotes} onChange={(e) => setUseNotes(e.target.checked)} />
              <Paperclip size={13} /> Use my uploaded notes as context
            </label>
          )}
          <span className="lang-badge-soft">
            {language === 'en' ? 'Responding in Simple English' : `Responding in ${langMeta.native}`}
          </span>
        </div>

        <div className="chat-messages">
          {messages.length === 0 && !loading ? (
            <div className="chat-empty-state">
              <AuroraMark size={56} idSuffix="chatEmpty" />
              <h3>Ask me anything — not just subjects</h3>
              <p>
                {language === 'en' ? (
                  <>Ask college questions <strong>or anything else</strong> — cricket, movies, coding, recipes, daily life. Simple English answers, using available information.</>
                ) : (
                  <>Ask in <strong>{langMeta.label}</strong> about any topic, or switch the dropdown above to <strong>English</strong>.</>
                )}
              </p>
              <div className="suggestion-grid">
                {SUGGESTION_CARDS.map((card) => (
                  <button key={card.title} className="suggestion-card" onClick={() => handleSend(card.prompt)}>
                    <div className="suggestion-card-head">
                      <span className={`suggestion-tag tile-${card.color}`}>{card.tag}</span>
                    </div>
                    <strong>{card.title}</strong>
                    <span>{card.subtitle}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="msg-row user-row">
                  <div className="msg-bubble user-bubble">{msg.content}</div>
                </div>
              ) : (
                <div key={idx} className="msg-row assistant-row">
                  <div className="msg-avatar">
                    <AuroraMark size={30} idSuffix={`msg${idx}`} />
                  </div>
                  <div className="msg-bubble assistant-bubble">
                    <MarkdownContent>{msg.content}</MarkdownContent>
                    <div className="msg-footer">
                      <div className="msg-footer-left">
                        <span className={`source-pill source-${msg.source || 'ai'}`}>
                          {msg.source === 'ai' ? '✦ Gemini AI (Live)' : 'Demo Mode (Not Live AI)'}
                        </span>
                        <button className="icon-text-btn" onClick={() => handleSpeak(msg, idx)}>
                          {speakingIdx === idx ? <Square size={13} /> : <Volume2 size={13} />}
                          {speakingIdx === idx ? 'Stop' : 'Read aloud'}
                        </button>
                      </div>
                      <button
                        className="icon-text-btn"
                        onClick={() => {
                          navigator.clipboard.writeText(msg.content);
                          showToast('Answer copied');
                        }}
                      >
                        <Copy size={13} /> Copy
                      </button>
                    </div>
                  </div>
                </div>
              )
            )
          )}

          {loading && (
            <div className="msg-row assistant-row">
              <div className="msg-avatar">
                <AuroraMark size={30} idSuffix="loading" />
              </div>
              <div className="msg-bubble assistant-bubble typing-bubble">
                <Loader2 size={16} className="spin accent-text" />
                <span className="muted small-text">AURORE is preparing your answer in {langMeta.native}…</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="error-banner">
            <AlertCircle size={17} />
            <span>{error}</span>
            <div className="error-banner-actions">
              <button
                className="link-btn"
                onClick={() => lastFailedRef.current && performRequest(lastFailedRef.current)}
              >
                Retry
              </button>
              <button className="icon-btn" onClick={() => setError('')} aria-label="Dismiss error">
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        <form
          className="chat-composer-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={CHAT_PLACEHOLDERS[language] || CHAT_PLACEHOLDERS.en}
          />
          <div className="chat-composer-buttons">
            <button
              type="button"
              className={`icon-btn mic-btn ${listening ? 'listening' : ''}`}
              onClick={toggleMic}
              title={`Speak in ${langMeta.label}`}
              aria-label="Voice input"
            >
              <Mic size={19} />
            </button>
            <button type="submit" className="btn btn-primary send-btn" disabled={loading || !input.trim()} aria-label="Send message">
              <Send size={18} />
            </button>
          </div>
        </form>
        <p className="chat-disclaimer">AURORE can make mistakes — verify critical formulas with your textbook.</p>
      </div>
    </div>
  );
}
