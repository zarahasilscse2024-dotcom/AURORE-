import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe2,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import { LANGUAGES } from '../data/languages.js';
import { testAiConnection } from '../api.js';

export default function SettingsModal({
  open,
  onClose,
  profile,
  onSaveProfile,
  language,
  onLanguageChange,
  aiActive,
  modelName,
}) {
  const [localProfile, setLocalProfile] = useState(profile);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [liveResult, setLiveResult] = useState(null);
  const [testError, setTestError] = useState('');
  const testSeqRef = useRef(0);

  const runLiveTest = useCallback(async () => {
    const seq = ++testSeqRef.current;
    setTesting(true);
    setTestError('');
    try {
      const data = await testAiConnection();
      if (seq !== testSeqRef.current) return;
      setLiveResult(data);
    } catch (err) {
      if (seq !== testSeqRef.current) return;
      setLiveResult(null);
      setTestError(err.message || 'Could not reach the AURORE server.');
    } finally {
      if (seq === testSeqRef.current) setTesting(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setLocalProfile(profile);
      setSaved(false);
      setLiveResult(null);
      setTestError('');
      runLiveTest();
    } else {
      // Cancel any in-flight result update when modal closes.
      testSeqRef.current += 1;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  function handleSave() {
    onSaveProfile(localProfile);
    setSaved(true);
    setTimeout(() => onClose(), 500);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>Preferences &amp; System Status</h3>
            <p>Customize your college profile and check if your Gemini API is connected</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="settings-section">
            <div className="section-title-row">
              <UserRound size={17} />
              <h4>Student Profile</h4>
            </div>
            <div className="form-grid two-cols">
              <label className="field">
                <span>Your Name (optional)</span>
                <input
                  value={localProfile.name || ''}
                  onChange={(e) => setLocalProfile({ ...localProfile, name: e.target.value })}
                  placeholder="e.g., Kaviya"
                />
              </label>
              <label className="field">
                <span>Course / Semester</span>
                <input
                  value={localProfile.course || ''}
                  onChange={(e) => setLocalProfile({ ...localProfile, course: e.target.value })}
                  placeholder="e.g., B.Tech CSE · Sem 4"
                />
              </label>
            </div>
          </div>

          <div className="settings-section">
            <div className="section-title-row">
              <Globe2 size={17} />
              <h4>Preferred AI Response Language</h4>
            </div>
            <select
              className="full-width-input"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native} ({l.label})
                </option>
              ))}
            </select>
            <p className="muted small-text">
              Set to <strong>English</strong> for simple, easy-to-understand English explanations. Applies to AI chat, PDF summaries, quizzes, flashcards, study plans, and read-aloud voice.
            </p>
          </div>

          <div className="settings-section status-box">
            <div className="section-title-row">
              <Server size={17} />
              <h4>Gemini API Integration Check</h4>
              <span className={`status-badge ${aiActive ? 'badge-green' : 'badge-amber'}`}>
                {aiActive ? 'Key Detected' : 'No Key Found'}
              </span>
            </div>
            <p className="muted small-text">
              {aiActive
                ? `A GEMINI_API_KEY is loaded on the server (preferred model: ${modelName || 'gemini-3.5-flash-lite'}). The live test below proves whether Google Gemini actually answers with it.`
                : 'The server has no GEMINI_API_KEY loaded, so AURORE is using its built-in demo engine (not live AI).'}
            </p>

            {testing && (
              <div className="api-test-card api-test-checking">
                <div className="api-test-head">
                  <Loader2 size={17} className="spin accent-text" />
                  <strong>Testing your API key with Google Gemini right now…</strong>
                </div>
                <p className="muted small-text">Sending a tiny real request to Gemini servers (takes a few seconds).</p>
              </div>
            )}

            {!testing && liveResult?.connected && (
              <div className="api-test-card api-test-ok" role="status">
                <div className="api-test-head">
                  <CheckCircle2 size={18} />
                  <strong>Yes! Your Gemini API is integrated and working.</strong>
                </div>
                <div className="api-test-meta">
                  <span>Model that answered: <strong>{liveResult.model}</strong></span>
                  <span>Response time: <strong>{(liveResult.latencyMs / 1000).toFixed(1)}s</strong></span>
                </div>
                <p className="api-test-sample">Live reply from Gemini: “{liveResult.sample}”</p>
              </div>
            )}

            {!testing && liveResult && !liveResult.connected && (
              <div className="api-test-card api-test-fail" role="alert">
                <div className="api-test-head">
                  <AlertCircle size={18} />
                  <strong>Your Gemini API is not responding right now.</strong>
                </div>
                <p className="small-text api-test-reason">{liveResult.reason}</p>
                <p className="muted small-text">
                  Fix: Check <code>GEMINI_API_KEY</code> in your server <code>.env</code> file, save it, then restart the server (<code>npm start</code>) and click Re-test.
                </p>
              </div>
            )}

            {!testing && testError && (
              <div className="api-test-card api-test-fail" role="alert">
                <div className="api-test-head">
                  <AlertCircle size={18} />
                  <strong>Could not reach the AURORE server.</strong>
                </div>
                <p className="small-text api-test-reason">{testError}</p>
                <p className="muted small-text">Make sure the backend is running with <code>npm start</code>.</p>
              </div>
            )}

            <div className="api-test-actions">
              <button className="btn btn-soft btn-small" onClick={runLiveTest} disabled={testing}>
                {testing ? <Loader2 size={14} className="spin" /> : liveResult ? <RefreshCw size={14} /> : <Zap size={14} />}
                {testing ? 'Testing…' : 'Re-test Live Connection'}
              </button>
            </div>

            {!aiActive && (
              <div className="env-instructions">
                <strong>Developer setup (server-only):</strong>
                <ol>
                  <li>
                    Get a free key at{' '}
                    <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
                      Google AI Studio ↗
                    </a>
                  </li>
                  <li>
                    In the project root folder, copy <code>.env.example</code> to <code>.env</code>
                  </li>
                  <li>
                    Set <code>GEMINI_API_KEY=your_key_here</code> inside that <code>.env</code> file
                  </li>
                  <li>Restart the server (<code>npm start</code> or <code>npm run dev</code>)</li>
                </ol>
              </div>
            )}

            <div className="security-note">
              <ShieldCheck size={17} />
              <span>
                <strong>Zero-exposure security:</strong> This test runs only on the backend. Your API key is never sent to or shown in the browser.
              </span>
            </div>
          </div>

          {saved && <p className="success-text small-text">Preferences saved.</p>}
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={handleSave}>
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
