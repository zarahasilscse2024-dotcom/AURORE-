import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  RotateCcw,
  Shuffle,
  Wand2,
  X,
} from 'lucide-react';
import { apiPost } from '../api.js';
import { getLanguageMeta } from '../data/languages.js';

export default function Flashcards({ notesText, language, showToast }) {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(10);
  const [cards, setCards] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function generateDeck() {
    if (!topic.trim() && !notesText.trim()) {
      setError('Enter a topic (e.g., Cell Division, Thermodynamics) or upload notes in PDF Summarizer first.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await apiPost('flashcards', { topic, notes: notesText, count, language });
      setCards(data.flashcards || []);
      setIndex(0);
      setFlipped(false);
      setKnown(new Set());
      if (data.notice) showToast(data.notice, 'warning');
      if (data.warning) showToast(data.warning, 'warning');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function goTo(nextIdx) {
    setFlipped(false);
    setTimeout(() => setIndex(nextIdx), 100);
  }

  function mark(isKnown) {
    setKnown((prev) => {
      const next = new Set(prev);
      if (isKnown) next.add(index);
      else next.delete(index);
      return next;
    });
    if (index < cards.length - 1) goTo(index + 1);
    else setFlipped(false);
  }

  function shuffleDeck() {
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setIndex(0);
    setFlipped(false);
    setKnown(new Set());
    showToast('Deck shuffled');
  }

  const current = cards[index];

  return (
    <div className="card exam-panel">
      <div className="card-header-row">
        <div className="section-title-row">
          <Layers size={20} className="accent-text" />
          <h3>Active Recall Flashcards</h3>
        </div>
        <span className="lang-badge-soft">Deck Language: {getLanguageMeta(language).native}</span>
      </div>

      <div className="generator-bar">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic for flashcards — e.g., Human Anatomy, Macroeconomics, Data Structures"
        />
        <select value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="Card count">
          {[6, 10, 15].map((n) => (
            <option key={n} value={n}>
              {n} cards
            </option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={generateDeck} disabled={loading}>
          {loading ? <Loader2 size={16} className="spin" /> : <Wand2 size={16} />}
          {loading ? 'Building deck…' : 'Generate Flashcards'}
        </button>
      </div>

      {notesText.trim() && (
        <p className="muted small-text generator-note-row">
          Automatically including your PDF Summarizer notes ({notesText.trim().split(/\s+/).length} words).
        </p>
      )}

      {error && (
        <div className="error-banner standalone-error">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button className="icon-btn" onClick={() => setError('')} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      {!current ? (
        <div className="empty-state-large compact-empty">
          <div className="empty-icon-glow">
            <Layers size={34} />
          </div>
          <h3>Memorize smarter, not longer</h3>
          <p>
            Generate flashcards on any college topic or from your uploaded PDF notes. Click a card to flip, then mark whether you knew the answer.
          </p>
        </div>
      ) : (
        <div className="flashcard-area">
          <div className="quiz-progress-row">
            <span>
              Card <strong>{index + 1}</strong> of {cards.length}
            </span>
            <div className="action-group">
              <span className="known-counter">{known.size} mastered</span>
              <button className="btn btn-small btn-ghost" onClick={shuffleDeck}>
                <Shuffle size={14} /> Shuffle
              </button>
            </div>
          </div>

          <div className="deck-dots">
            {cards.map((_, i) => (
              <button
                key={i}
                aria-label={`Go to card ${i + 1}`}
                className={`deck-dot ${i === index ? 'current' : ''} ${known.has(i) ? 'known' : ''}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>

          <div className="flashcard-scene" onClick={() => setFlipped((f) => !f)}>
            <div className={`flashcard ${flipped ? 'is-flipped' : ''}`}>
              <div className="flashcard-face flashcard-front">
                <span className="card-face-label">{known.has(index) ? 'Mastered ✓' : 'Question'}</span>
                <h3 className="flashcard-question-title">{current.front}</h3>
                <span className="flip-hint">Click card to reveal answer</span>
              </div>
              <div className="flashcard-face flashcard-back">
                <span className="card-face-label">Answer</span>
                <p className="flashcard-answer-text">{current.back}</p>
                <span className="flip-hint">Click card to see question</span>
              </div>
            </div>
          </div>

          <div className="flashcard-actions">
            <button
              className="btn btn-ghost"
              onClick={() => goTo(Math.max(0, index - 1))}
              disabled={index === 0}
            >
              <ChevronLeft size={16} /> Prev
            </button>
            <div className="flashcard-mark-btns">
              <button className="btn btn-review" onClick={() => mark(false)}>
                <RotateCcw size={15} /> Review Again
              </button>
              <button className="btn btn-success" onClick={() => mark(true)}>
                <CheckCircle2 size={15} /> Got It
              </button>
            </div>
            <button
              className="btn btn-ghost"
              onClick={() => goTo(Math.min(cards.length - 1, index + 1))}
              disabled={index === cards.length - 1}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
