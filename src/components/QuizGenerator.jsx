import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  Upload,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { apiPost, uploadNotesFile } from '../api.js';
import MarkdownContent from './MarkdownContent.jsx';
import { getLanguageMeta } from '../data/languages.js';

const TOPIC_SUGGESTIONS = [
  'Operating Systems',
  'Indian Geography',
  'Python Programming',
  'World History',
  'Human Body',
  'Cricket',
];

function cleanInline(text = '') {
  return String(text).replace(/\*\*/g, '').replace(/`/g, '');
}

export default function QuizGenerator({ notesText, onNotesUpdate, seedTopic, onConsumeSeed, language, showToast }) {
  const [sourceMode, setSourceMode] = useState('topic'); // 'topic' | 'pdf'
  const [topic, setTopic] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [source, setSource] = useState('');
  const [modelUsed, setModelUsed] = useState('');
  const [warning, setWarning] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (seedTopic) {
      setTopic(seedTopic);
      setSourceMode(notesText.trim().length >= 40 ? 'pdf' : 'topic');
      onConsumeSeed();
    }
  }, [seedTopic, onConsumeSeed, notesText]);

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const data = await uploadNotesFile(file);
      setPdfName(data.filename || file.name);
      if (onNotesUpdate) onNotesUpdate(data.text);
      setSourceMode('pdf');
      showToast(`Uploaded ${data.filename || file.name} — ready to make a quiz from it!`);
    } catch (err) {
      setError(err.message || 'Could not read this file. Please try a PDF or TXT with selectable text.');
    } finally {
      setUploading(false);
    }
  }

  function switchMode(nextMode) {
    setSourceMode(nextMode);
    setError('');
    setWarning('');
  }

  async function generateQuiz() {
    if (sourceMode === 'topic' && !topic.trim()) {
      setError('Please type any topic first (for example: Indian Geography, Python, Photosynthesis, or IPL).');
      return;
    }
    if (sourceMode === 'pdf' && notesText.trim().length < 40) {
      setError('Please upload a PDF first (with at least a paragraph of readable text) to generate questions from it.');
      return;
    }

    setError('');
    setWarning('');
    setLoading(true);
    try {
      const data = await apiPost(
        'quiz',
        {
          topic: topic.trim(),
          notes: sourceMode === 'pdf' ? notesText : '',
          difficulty,
          count,
          language,
        },
        95000
      );
      setQuestions(data.questions || []);
      setCurrentIndex(0);
      setAnswers({});
      setFinished(false);
      setSource(data.source || 'ai');
      setModelUsed(data.model || '');
      if (data.warning) {
        setWarning(data.warning);
        showToast(data.warning, 'warning');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function chooseOption(idx) {
    if (answers[currentIndex] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [currentIndex]: idx }));
  }

  const score = questions.reduce((sum, q, idx) => sum + (answers[idx] === q.answerIndex ? 1 : 0), 0);
  const q = questions[currentIndex];
  const answered = q && answers[currentIndex] !== undefined;
  const wordCount = notesText.trim() ? notesText.trim().split(/\s+/).length : 0;

  return (
    <div className="card exam-panel">
      <div className="card-header-row">
        <div className="section-title-row">
          <BrainCircuit size={20} className="accent-text" />
          <h3>MCQ Quiz Studio</h3>
        </div>
        <span className="lang-badge-soft">Quiz Language: {getLanguageMeta(language).native}</span>
      </div>

      <div className="mode-bar quiz-source-tabs">
        <button
          type="button"
          className={`mode-chip ${sourceMode === 'topic' ? 'active' : ''}`}
          onClick={() => switchMode('topic')}
        >
          <Sparkles size={15} /> Quiz on Any Topic
        </button>
        <button
          type="button"
          className={`mode-chip ${sourceMode === 'pdf' ? 'active' : ''}`}
          onClick={() => switchMode('pdf')}
        >
          <FileText size={15} /> Quiz from PDF
        </button>
      </div>

      {sourceMode === 'pdf' && (
        <div className="quiz-pdf-source-box">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.csv"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
          {notesText.trim().length >= 40 ? (
            <div className="pdf-active-card">
              <div className="pdf-active-info">
                <CheckCircle2 size={18} className="success-text" />
                <div>
                  <strong>{pdfName || 'PDF / Notes attached'}</strong>
                  <span className="muted small-text"> · {wordCount} words ready — questions will come from this material</span>
                </div>
              </div>
              <div className="pdf-active-actions">
                <button type="button" className="btn btn-soft btn-small" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                  {uploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
                  Replace PDF
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => {
                    setPdfName('');
                    if (onNotesUpdate) onNotesUpdate('');
                  }}
                  title="Remove attached notes"
                  aria-label="Remove attached notes"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div className="pdf-upload-box">
              <Upload size={22} className="accent-text" />
              <div>
                <strong>Upload your PDF or notes file</strong>
                <p className="muted small-text">Supported: PDF, TXT, Markdown (up to 10 MB). Quiz questions will be made from this file only.</p>
              </div>
              <button type="button" className="btn btn-soft btn-small" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
                {uploading ? 'Uploading…' : 'Choose PDF'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="generator-bar">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !loading) generateQuiz();
          }}
          placeholder={
            sourceMode === 'topic'
              ? 'Type ANY topic — e.g., Photosynthesis, Python, Cricket, World War 2…'
              : 'Optional focus inside your PDF (or leave blank for whole PDF)'
          }
          aria-label={sourceMode === 'topic' ? 'Quiz topic' : 'Optional focus topic'}
        />
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Difficulty">
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
        <select value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label="Number of questions">
          {[3, 5, 10, 15, 20].map((n) => (
            <option key={n} value={n}>
              {n} Qs
            </option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={generateQuiz} disabled={loading || uploading}>
          {loading ? <Loader2 size={16} className="spin" /> : <Wand2 size={16} />}
          {loading ? 'Generating…' : 'Generate Quiz'}
        </button>
      </div>

      {sourceMode === 'topic' ? (
        <div className="generator-note-row topic-suggestion-row">
          <span className="muted small-text">Try:</span>
          {TOPIC_SUGGESTIONS.map((s) => (
            <button key={s} type="button" className="topic-chip" onClick={() => setTopic(s)}>
              {s}
            </button>
          ))}
        </div>
      ) : (
        <p className="generator-note-row muted small-text">
          PDF mode uses your uploaded material as the source. Uploaded PDFs are shared with PDF Summarizer too.
        </p>
      )}

      {warning && !loading && (
        <div className="quiz-warning-banner">
          <AlertCircle size={16} />
          <span>{warning}</span>
          <button className="icon-btn" onClick={() => setWarning('')} aria-label="Dismiss warning">
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <div className="error-banner standalone-error">
          <AlertCircle size={17} />
          <span>{error}</span>
          <div className="error-banner-actions">
            <button className="link-btn" onClick={generateQuiz} disabled={loading}>
              Try Again
            </button>
            <button className="icon-btn" onClick={() => setError('')} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {!questions.length ? (
        <div className="empty-state-large compact-empty">
          <div className="empty-icon-glow">
            <BrainCircuit size={34} />
          </div>
          <h3>{sourceMode === 'topic' ? 'Quiz on ANY topic — just like ChatGPT' : 'Turn your PDF into an MCQ quiz'}</h3>
          <p>
            {sourceMode === 'topic'
              ? 'No PDF needed! Type any subject or general topic, pick the number of questions (e.g., 10 Qs), and click Generate Quiz.'
              : 'Upload your PDF above and pick the number of questions. Every question is based on your document.'}
          </p>
        </div>
      ) : finished ? (
        <div className="quiz-results">
          <div className="score-badge-circle">
            <Trophy size={28} />
            <strong>
              {score} / {questions.length}
            </strong>
            <span>{Math.round((score / questions.length) * 100)}% Score</span>
          </div>
          <h3>
            {score === questions.length
              ? 'Outstanding! You mastered this topic.'
              : score >= questions.length * 0.6
                ? 'Great job! Let’s review what you missed.'
                : 'Good practice — review the explanations below.'}
          </h3>
          <div className="review-list">
            {questions.map((item, idx) => {
              const correct = answers[idx] === item.answerIndex;
              return (
                <div key={idx} className={`review-item ${correct ? 'correct' : 'incorrect'}`}>
                  <strong>
                    {idx + 1}. {cleanInline(item.question)}
                  </strong>
                  <p>
                    Your answer: <b>{cleanInline(item.options[answers[idx]] || 'Not answered')}</b>
                  </p>
                  {!correct && (
                    <p>
                      Correct answer: <b className="success-text">{cleanInline(item.options[item.answerIndex])}</b>
                    </p>
                  )}
                  <p className="muted">{item.explanation}</p>
                </div>
              );
            })}
          </div>
          <div className="center-btn-row">
            <button className="btn btn-primary" onClick={generateQuiz}>
              <RotateCcw size={16} /> Generate New Quiz
            </button>
          </div>
        </div>
      ) : (
        <div className="quiz-active">
          <div className="quiz-progress-row">
            <span>
              Question <strong>{currentIndex + 1}</strong> of {questions.length}
            </span>
            <div className="quiz-source-badges">
              {modelUsed && source === 'ai' && <span className="muted small-text">{modelUsed}</span>}
              <span className={`source-pill source-${source === 'ai' ? 'ai' : 'demo'}`}>
                {source === 'ai' ? '✦ Gemini AI (Live)' : 'Offline Demo'}
              </span>
            </div>
          </div>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} />
          </div>

          <div className="quiz-question-text">
            <MarkdownContent>{q.question}</MarkdownContent>
          </div>

          <div className="quiz-options">
            {q.options.map((opt, idx) => {
              const isCorrect = idx === q.answerIndex;
              const isChosen = answers[currentIndex] === idx;
              let cls = '';
              if (answered && isCorrect) cls = 'option-correct';
              else if (answered && isChosen && !isCorrect) cls = 'option-wrong';
              return (
                <button key={idx} className={`quiz-option ${cls}`} onClick={() => chooseOption(idx)} disabled={answered}>
                  <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                  <span className="option-text">{cleanInline(opt)}</span>
                  {answered && isCorrect && <CheckCircle2 size={20} className="success-text" />}
                  {answered && isChosen && !isCorrect && <XCircle size={20} className="danger-text" />}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="explanation-box">
              <strong>{answers[currentIndex] === q.answerIndex ? '✓ Correct! ' : '✗ Incorrect — here’s why: '}</strong>
              {q.explanation}
            </div>
          )}

          <div className="quiz-nav-row">
            <button className="btn btn-ghost" onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))} disabled={currentIndex === 0}>
              <ChevronLeft size={16} /> Previous
            </button>
            {currentIndex < questions.length - 1 ? (
              <button className="btn btn-primary" onClick={() => setCurrentIndex((i) => i + 1)} disabled={!answered}>
                Next Question <ChevronRight size={16} />
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => setFinished(true)} disabled={!answered}>
                Submit &amp; View Score <Trophy size={16} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
