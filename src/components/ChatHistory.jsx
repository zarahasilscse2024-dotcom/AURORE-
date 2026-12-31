import React, { useMemo, useState } from 'react';
import { Download, MessageSquareText, Plus, Search, Trash2 } from 'lucide-react';
import { LANGUAGES, getLanguageMeta } from '../data/languages.js';

function stripMd(text = '') {
  return text.replace(/[#*`_>|]/g, '').replace(/\s+/g, ' ').trim();
}

export default function ChatHistory({ conversations, onOpenConversation, onDeleteConversation, onStartNewChat }) {
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [confirmId, setConfirmId] = useState(null);

  const sorted = useMemo(() => {
    return [...conversations]
      .filter((c) => {
        const matchesQuery =
          !query.trim() ||
          c.title.toLowerCase().includes(query.toLowerCase()) ||
          (c.messages || []).some((m) => m.content.toLowerCase().includes(query.toLowerCase()));
        const matchesLang = langFilter === 'all' || (c.language || 'en') === langFilter;
        return matchesQuery && matchesLang;
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [conversations, query, langFilter]);

  const totalMessages = conversations.reduce((sum, c) => sum + (c.messages?.length || 0), 0);
  const langsUsed = new Set(conversations.map((c) => c.language || 'en')).size;

  function exportConversation(conv) {
    const content =
      `# ${conv.title}\n\n_Saved in AURORE · ${new Date(conv.createdAt).toLocaleString()}_\n\n` +
      conv.messages
        .map((m) => `## ${m.role === 'user' ? 'Student' : 'AURORE'}\n\n${m.content}\n`)
        .join('\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conv.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'conversation'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page-stack">
      <div className="history-summary-row">
        <div className="history-stat-pill">
          <strong>{conversations.length}</strong> Saved Chats
        </div>
        <div className="history-stat-pill">
          <strong>{totalMessages}</strong> Total Messages
        </div>
        <div className="history-stat-pill">
          <strong>{langsUsed}</strong> Languages Used
        </div>
        <button className="btn btn-primary history-new-btn" onClick={onStartNewChat}>
          <Plus size={16} /> Start New Chat
        </button>
      </div>

      <div className="card history-filter-bar">
        <div className="search-input-wrap">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations by title or keyword…"
          />
        </div>
        <select value={langFilter} onChange={(e) => setLangFilter(e.target.value)}>
          <option value="all">All Languages</option>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native}
            </option>
          ))}
        </select>
      </div>

      {sorted.length === 0 ? (
        <div className="card empty-state-large">
          <MessageSquareText size={36} className="accent-text" />
          <h3>{conversations.length === 0 ? 'No conversations saved yet' : 'No matching conversations'}</h3>
          <p>
            {conversations.length === 0
              ? 'Every question you ask AURORE is automatically saved here so you can revisit it anytime — even after closing your browser.'
              : 'Try a different search keyword or language filter.'}
          </p>
          {conversations.length === 0 && (
            <button className="btn btn-primary" onClick={onStartNewChat}>
              Ask Your First Question
            </button>
          )}
        </div>
      ) : (
        <div className="history-grid">
          {sorted.map((conv) => {
            const lastMsg = conv.messages?.[conv.messages.length - 1];
            const langMeta = getLanguageMeta(conv.language || 'en');
            return (
              <div key={conv.id} className="card history-card">
                <div className="history-card-top">
                  <span className="lang-badge-soft">{langMeta.native}</span>
                  <span className="muted small-text">
                    {conv.updatedAt
                      ? new Date(conv.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) +
                        ', ' +
                        new Date(conv.updatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                      : ''}
                  </span>
                </div>
                <h3 className="history-title">{conv.title}</h3>
                <p className="history-preview">
                  {lastMsg ? stripMd(lastMsg.content).slice(0, 140) : 'Empty conversation'}…
                </p>
                <div className="history-meta-row">
                  <span>{conv.messages?.length || 0} messages</span>
                  {conv.subject && <span>· {conv.subject}</span>}
                </div>
                <div className="history-card-actions">
                  <button className="btn btn-small btn-soft" onClick={() => onOpenConversation(conv.id)}>
                    Reopen Chat
                  </button>
                  <button className="icon-btn" title="Export as Markdown" onClick={() => exportConversation(conv)}>
                    <Download size={16} />
                  </button>
                  {confirmId === conv.id ? (
                    <button
                      className="btn btn-small btn-danger-soft"
                      onClick={() => {
                        onDeleteConversation(conv.id);
                        setConfirmId(null);
                      }}
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button className="icon-btn danger-text" title="Delete" onClick={() => setConfirmId(conv.id)}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
