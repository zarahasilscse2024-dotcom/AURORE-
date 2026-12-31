import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Copy,
  Download,
  FileText,
  FileUp,
  Globe2,
  Loader2,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { apiPost, uploadNotesFile } from '../api.js';
import MarkdownContent from './MarkdownContent.jsx';
import { SAMPLE_NOTES } from '../data/samples.js';
import { getLanguageMeta } from '../data/languages.js';

export default function PdfSummarizer({
  notesText,
  setNotesText,
  subject,
  setSubject,
  language,
  onSendToQuiz,
  showToast,
}) {
  const [length, setLength] = useState('medium');
  const [summary, setSummary] = useState('');
  const [source, setSource] = useState('');
  const [fileName, setFileName] = useState('');
  const [pageCount, setPageCount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const langMeta = getLanguageMeta(language);

  const wordCount = notesText.trim() ? notesText.trim().split(/\s+/).length : 0;

  async function handleFile(file) {
    if (!file) return;
    setError('');
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'txt', 'md', 'csv'].includes(ext || '')) {
      setError('Unsupported file format. Please upload a PDF, TXT, or Markdown (.md) file.');
      return;
    }
    setUploading(true);
    try {
      const data = await uploadNotesFile(file);
      setNotesText(data.text);
      setFileName(data.filename);
      setPageCount(data.pages || null);
      showToast(`Extracted text from "${data.filename}"${data.pages ? ` (${data.pages} pages)` : ''}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleSummarize() {
    if (notesText.trim().length < 30) {
      setError('Please upload a PDF or paste some lecture notes first — or click one of the sample notes on the left.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await apiPost('summarize', { text: notesText, length, subject, language });
      setSummary(data.output);
      setSource(data.source);
      if (data.warning) showToast(data.warning, 'warning');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function downloadMarkdown() {
    const blob = new Blob([summary], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(subject || 'aurore-summary').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-summary.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="notes-layout">
      <div className="card notes-source-panel">
        <div className="card-header-row">
          <div className="section-title-row">
            <FileText size={19} className="accent-text" />
            <h3>Upload Your Material</h3>
          </div>
          {notesText && (
            <button
              className="icon-text-btn muted"
              onClick={() => {
                setNotesText('');
                setFileName('');
                setPageCount(null);
              }}
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>

        <div
          className={`dropzone ${dragOver ? 'drag-over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="dropzone-icon">
            {uploading ? <Loader2 size={26} className="spin accent-text" /> : <FileUp size={26} className="accent-text" />}
          </div>
          <div>
            <strong>{uploading ? 'Extracting text from your PDF…' : 'Drop your PDF here or click to browse'}</strong>
            <span>Supports PDF, TXT &amp; Markdown (.md) · Up to 10 MB</span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.csv"
            hidden
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>

        {fileName && (
          <div className="file-meta-pill">
            <FileText size={14} />
            <span>{fileName}</span>
            {pageCount && <em>{pageCount} pages</em>}
          </div>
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

        <div className="sample-row">
          <span className="muted small-text">No PDF handy? Try:</span>
          {SAMPLE_NOTES.map((s) => (
            <button
              key={s.label}
              className="chip chip-small"
              onClick={() => {
                setNotesText(s.text);
                setSubject(s.subject);
                setFileName(`Sample — ${s.label}.txt`);
                setPageCount(null);
                setError('');
                showToast(`Loaded sample: ${s.label}`);
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (e.g., Operating Systems, Biology)"
          className="full-width-input"
        />

        <textarea
          className="notes-textarea"
          value={notesText}
          onChange={(e) => setNotesText(e.target.value)}
          placeholder="Uploaded text appears here — or paste your own lecture notes directly…"
        />

        <div className="source-footer-row">
          <span className="muted small-text">{wordCount} words extracted</span>
          <div className="segmented-control">
            {[
              { id: 'short', label: 'Quick' },
              { id: 'medium', label: 'Balanced' },
              { id: 'detailed', label: 'Detailed' },
            ].map((opt) => (
              <button key={opt.id} className={length === opt.id ? 'active' : ''} onClick={() => setLength(opt.id)}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button className="btn btn-primary full-width-btn" onClick={handleSummarize} disabled={loading || uploading}>
          {loading ? <Loader2 size={17} className="spin" /> : <Wand2 size={17} />}
          {loading ? 'Summarizing your document…' : `Summarize in ${langMeta.native}`}
        </button>
      </div>

      <div className="card notes-output-panel">
        {summary ? (
          <>
            <div className="card-header-row">
              <div className="section-title-row">
                <Sparkles size={18} className="accent-text" />
                <h3>Summarized Notes</h3>
                <span className={`source-pill source-${source || 'ai'}`}>
                  {source === 'ai' ? '✦ Gemini AI' : 'Demo Engine'}
                </span>
              </div>
              <div className="action-group">
                <span className="lang-badge-soft">
                  <Globe2 size={12} /> {langMeta.native}
                </span>
                <button
                  className="btn btn-small btn-ghost"
                  onClick={() => {
                    navigator.clipboard.writeText(summary);
                    showToast('Summary copied to clipboard');
                  }}
                >
                  <Copy size={14} /> Copy
                </button>
                <button className="btn btn-small btn-ghost" onClick={downloadMarkdown}>
                  <Download size={14} /> Export
                </button>
              </div>
            </div>
            <div className="scrollable-output">
              <MarkdownContent>{summary}</MarkdownContent>
            </div>
            <div className="handoff-bar">
              <div>
                <strong>Test yourself on this chapter</strong>
                <span>Create an MCQ quiz directly from this material.</span>
              </div>
              <button className="btn btn-primary btn-small" onClick={() => onSendToQuiz(subject)}>
                Generate Quiz <ArrowRight size={15} />
              </button>
            </div>
          </>
        ) : loading ? (
          <div className="skeleton-wrap">
            <p className="muted small-text">AURORE is reading your document and structuring key concepts…</p>
            <div className="skeleton-line w-40" />
            <div className="skeleton-line w-100" />
            <div className="skeleton-line w-90" />
            <div className="skeleton-line w-95" />
            <div className="skeleton-line w-60" />
            <div className="skeleton-line w-85" />
          </div>
        ) : (
          <div className="empty-state-large">
            <div className="empty-icon-glow">
              <FileText size={34} />
            </div>
            <h3>Your crisp, exam-ready summary appears here</h3>
            <p>
              Upload a lecture PDF and choose Quick, Balanced, or Detailed summaries — AURORE extracts key ideas, important terms, and exam pointers.
            </p>
            <ul className="empty-check-list">
              <li>Real PDF text extraction powered by a secure backend</li>
              <li>Summaries available in English and 8 Indian languages</li>
              <li>One-click handoff to Quiz Generator &amp; Flashcards</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
