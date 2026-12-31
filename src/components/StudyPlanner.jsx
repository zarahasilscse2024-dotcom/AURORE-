import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  GraduationCap,
  Loader2,
  Plus,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { apiPost } from '../api.js';
import MarkdownContent from './MarkdownContent.jsx';
import { getLanguageMeta } from '../data/languages.js';

const COLOR_OPTIONS = ['blue', 'lavender', 'sky', 'mint', 'violet'];

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target - today) / 86400000);
}

function countdownLabel(diff) {
  if (diff === null) return 'No date';
  if (diff < 0) return 'Passed';
  if (diff === 0) return 'Today!';
  if (diff === 1) return 'Tomorrow';
  return `In ${diff} days`;
}

export default function StudyPlanner({ planner, setPlanner, language, showToast }) {
  const [tab, setTab] = useState('tasks');
  const [error, setError] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskFilter, setTaskFilter] = useState('all');

  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subCredits, setSubCredits] = useState(4);
  const [subColor, setSubColor] = useState('blue');

  const [examTitle, setExamTitle] = useState('');
  const [examSubject, setExamSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examNotes, setExamNotes] = useState('');

  const [planTopic, setPlanTopic] = useState('');
  const [planExamDate, setPlanExamDate] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [weakAreas, setWeakAreas] = useState('');
  const [plan, setPlan] = useState('');
  const [planLoading, setPlanLoading] = useState(false);

  function updateSection(key, updater) {
    setPlanner((prev) => ({ ...prev, [key]: updater(prev[key] || []) }));
  }

  function addTask(e) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    updateSection('tasks', (list) => [
      {
        id: `t-${Date.now()}`,
        title: taskTitle.trim(),
        subject: taskSubject || planner.subjects?.[0]?.name || 'General',
        dueDate: taskDue,
        priority: taskPriority,
        done: false,
      },
      ...list,
    ]);
    setTaskTitle('');
    setTaskDue('');
    showToast('Deadline added');
  }

  function addSubject(e) {
    e.preventDefault();
    if (!subName.trim()) return;
    updateSection('subjects', (list) => [
      { id: `s-${Date.now()}`, name: subName.trim(), code: subCode.trim(), credits: Number(subCredits) || 3, color: subColor },
      ...list,
    ]);
    setSubName('');
    setSubCode('');
    showToast('Subject added');
  }

  function addExam(e) {
    e.preventDefault();
    if (!examTitle.trim() || !examDate) {
      setError('Please provide both an exam title and exam date.');
      return;
    }
    setError('');
    updateSection('exams', (list) =>
      [
        ...list,
        {
          id: `e-${Date.now()}`,
          title: examTitle.trim(),
          subject: examSubject || 'General',
          examDate,
          notes: examNotes.trim(),
        },
      ].sort((a, b) => a.examDate.localeCompare(b.examDate))
    );
    setExamTitle('');
    setExamDate('');
    setExamNotes('');
    showToast('Exam added to timetable');
  }

  async function generateStudyPlan() {
    const baseTopic = planTopic.trim() || (planner.subjects || []).map((s) => s.name).join(', ');
    if (!baseTopic) {
      setError('Add at least one subject or enter a study focus first.');
      return;
    }
    const enrichedTopic =
      `${baseTopic}` +
      (planner.subjects?.length ? ` (My subjects: ${planner.subjects.map((s) => s.name).join(', ')})` : '') +
      (planner.exams?.length
        ? ` (Upcoming exams: ${planner.exams.map((e) => `${e.title} on ${e.examDate}`).join('; ')})`
        : '') +
      (planner.tasks?.filter((t) => !t.done).length
        ? ` (Pending deadlines: ${planner.tasks.filter((t) => !t.done).slice(0, 6).map((t) => t.title).join('; ')})`
        : '');

    const targetDate =
      planExamDate ||
      [...(planner.exams || [])]
        .map((e) => e.examDate)
        .filter(Boolean)
        .sort()[0] ||
      '';

    setError('');
    setPlanLoading(true);
    try {
      const data = await apiPost('plan', {
        topic: enrichedTopic,
        examDate: targetDate,
        hoursPerDay,
        weakAreas,
        language,
      });
      setPlan(data.output);
      if (data.warning) showToast(data.warning, 'warning');
    } catch (err) {
      setError(err.message);
    } finally {
      setPlanLoading(false);
    }
  }

  const filteredTasks = (planner.tasks || []).filter((t) => {
    if (taskFilter === 'active') return !t.done;
    if (taskFilter === 'done') return t.done;
    return true;
  });

  const completedCount = (planner.tasks || []).filter((t) => t.done).length;
  const subjectNames = [...new Set((planner.subjects || []).map((s) => s.name))];

  return (
    <div className="page-stack">
      <div className="exam-tabs">
        <button className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>
          <CheckCircle2 size={17} /> Deadlines &amp; Tasks
        </button>
        <button className={tab === 'subjects' ? 'active' : ''} onClick={() => setTab('subjects')}>
          <BookOpen size={17} /> Subjects
        </button>
        <button className={tab === 'exams' ? 'active' : ''} onClick={() => setTab('exams')}>
          <GraduationCap size={17} /> Exams
        </button>
        <button className={tab === 'plan' ? 'active' : ''} onClick={() => setTab('plan')}>
          <CalendarClock size={17} /> AI Study Plan
        </button>
      </div>

      {error && (
        <div className="error-banner">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button className="icon-btn" onClick={() => setError('')} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="planner-layout">
          <div className="card planner-form-card">
            <div className="section-title-row">
              <CalendarClock size={18} className="accent-text" />
              <h3>New Deadline / Task</h3>
            </div>
            <form className="planner-form" onSubmit={addTask}>
              <label className="field">
                <span>Assignment / Task</span>
                <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="e.g., Submit DBMS ER-diagram assignment" />
              </label>
              <label className="field">
                <span>Subject</span>
                <select value={taskSubject} onChange={(e) => setTaskSubject(e.target.value)}>
                  <option value="">Choose a subject…</option>
                  {subjectNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-grid two-cols">
                <label className="field">
                  <span>Due Date</span>
                  <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
                </label>
                <label className="field">
                  <span>Priority</span>
                  <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </label>
              </div>
              <button className="btn btn-primary full-width-btn" type="submit">
                <Plus size={17} /> Add Deadline
              </button>
            </form>
          </div>

          <div className="card planner-list-card">
            <div className="card-header-row">
              <h3>
                Deadlines <span className="muted">({completedCount}/{planner.tasks?.length || 0} done)</span>
              </h3>
              <div className="segmented-control">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'done', label: 'Done' },
                ].map((f) => (
                  <button key={f.id} className={taskFilter === f.id ? 'active' : ''} onClick={() => setTaskFilter(f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            {filteredTasks.length === 0 ? (
              <p className="muted small-text empty-pad">No deadlines in this view. Add one on the left!</p>
            ) : (
              <div className="planner-task-list">
                {filteredTasks.map((task) => (
                  <div key={task.id} className={`planner-task-item ${task.done ? 'is-done' : ''}`}>
                    <button
                      className="task-check"
                      onClick={() =>
                        updateSection('tasks', (list) => list.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))
                      }
                      aria-label="Toggle task"
                    >
                      {task.done ? <CheckCircle2 size={21} className="success-text" /> : <Circle size={21} />}
                    </button>
                    <div className="planner-task-body">
                      <strong>{task.title}</strong>
                      <div className="task-meta">
                        <span className="subject-pill">{task.subject}</span>
                        {task.dueDate && <span>Due {new Date(`${task.dueDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
                        <span className={`priority-badge priority-badge-${task.priority}`}>{task.priority}</span>
                      </div>
                    </div>
                    <button
                      className="icon-btn danger-text"
                      onClick={() => updateSection('tasks', (list) => list.filter((t) => t.id !== task.id))}
                      aria-label="Delete task"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'subjects' && (
        <div className="page-stack">
          <form className="card subject-add-bar" onSubmit={addSubject}>
            <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subject name (e.g., Computer Networks)" />
            <input value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="Course code (e.g., CS305)" />
            <input type="number" min={1} max={10} value={subCredits} onChange={(e) => setSubCredits(e.target.value)} aria-label="Credits" />
            <div className="color-swatch-row">
              {COLOR_OPTIONS.map((c) => (
                <button
                  type="button"
                  key={c}
                  className={`color-swatch swatch-${c} ${subColor === c ? 'active' : ''}`}
                  onClick={() => setSubColor(c)}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
            <button className="btn btn-primary" type="submit">
              <Plus size={16} /> Add Subject
            </button>
          </form>

          <div className="subjects-grid">
            {(planner.subjects || []).map((sub) => {
              const pendingForSub = (planner.tasks || []).filter((t) => t.subject === sub.name && !t.done).length;
              const examsForSub = (planner.exams || []).filter((ex) => ex.subject === sub.name && daysUntil(ex.examDate) >= 0).length;
              return (
                <div key={sub.id} className={`card subject-card subj-${sub.color || 'blue'}`}>
                  <div className="subject-card-head">
                    <span className="subject-code-pill">{sub.code || 'SUB'}</span>
                    <button
                      className="icon-btn danger-text"
                      onClick={() => updateSection('subjects', (list) => list.filter((s) => s.id !== sub.id))}
                      aria-label={`Delete ${sub.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <h3>{sub.name}</h3>
                  <div className="subject-meta-row">
                    <span>{sub.credits} credits</span>
                    <span>· {pendingForSub} pending tasks</span>
                    <span>· {examsForSub} upcoming exams</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'exams' && (
        <div className="planner-layout">
          <form className="card planner-form-card planner-form" onSubmit={addExam}>
            <div className="section-title-row">
              <GraduationCap size={18} className="accent-text" />
              <h3>Add Exam to Timetable</h3>
            </div>
            <label className="field">
              <span>Exam Name</span>
              <input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} placeholder="e.g., DBMS Mid-Semester" />
            </label>
            <label className="field">
              <span>Subject</span>
              <input value={examSubject} onChange={(e) => setExamSubject(e.target.value)} list="planner-subject-datalist" placeholder="e.g., DBMS" />
              <datalist id="planner-subject-datalist">
                {subjectNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>
            <label className="field">
              <span>Exam Date</span>
              <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </label>
            <label className="field">
              <span>Chapters / Syllabus Notes (optional)</span>
              <input value={examNotes} onChange={(e) => setExamNotes(e.target.value)} placeholder="Units 1–3, focus on SQL & Normalization" />
            </label>
            <button className="btn btn-primary full-width-btn" type="submit">
              <Plus size={16} /> Save Exam
            </button>
          </form>

          <div className="exams-list">
            {(planner.exams || []).length === 0 ? (
              <div className="card empty-state-large compact-empty">
                <h3>No exams scheduled</h3>
                <p>Add your semester mid-sem and end-sem dates on the left to track countdowns.</p>
              </div>
            ) : (
              [...planner.exams]
                .sort((a, b) => a.examDate.localeCompare(b.examDate))
                .map((exam) => {
                  const diff = daysUntil(exam.examDate);
                  const d = new Date(`${exam.examDate}T00:00:00`);
                  return (
                    <div key={exam.id} className="card exam-card">
                      <div className="exam-date-box">
                        <strong>{d.toLocaleDateString('en-IN', { day: '2-digit' })}</strong>
                        <span>{d.toLocaleDateString('en-IN', { month: 'short' })}</span>
                      </div>
                      <div className="exam-card-body">
                        <h3>{exam.title}</h3>
                        <span className="muted small-text">
                          {exam.subject} · {d.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric' })}
                        </span>
                        {exam.notes && <p className="small-text syllabus-text">{exam.notes}</p>}
                      </div>
                      <div className="exam-card-right">
                        <span className={`countdown-pill ${diff <= 3 ? 'urgent' : diff <= 7 ? 'soon' : 'calm'}`}>
                          {countdownLabel(diff)}
                        </span>
                        <button
                          className="icon-btn danger-text"
                          onClick={() => updateSection('exams', (list) => list.filter((e) => e.id !== exam.id))}
                          aria-label="Delete exam"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {tab === 'plan' && (
        <div className="card exam-panel">
          <div className="section-title-row" style={{ marginBottom: 14 }}>
            <CalendarClock size={20} className="accent-text" />
            <h3>AI Study Plan Generator</h3>
            <span className="lang-badge-soft">{getLanguageMeta(language).native}</span>
          </div>
          <p className="muted small-text" style={{ marginBottom: 16 }}>
            Automatically factors in your saved subjects, exam dates, and pending deadlines from this planner.
          </p>
          <div className="plan-form-grid">
            <label className="field">
              <span>Primary Focus (optional — defaults to all subjects)</span>
              <input value={planTopic} onChange={(e) => setPlanTopic(e.target.value)} placeholder="e.g., Mid-semester Computer Science" />
            </label>
            <label className="field">
              <span>Target Exam Date</span>
              <input type="date" value={planExamDate} onChange={(e) => setPlanExamDate(e.target.value)} />
            </label>
            <label className="field">
              <span>Daily Study Hours</span>
              <input type="number" min={1} max={12} value={hoursPerDay} onChange={(e) => setHoursPerDay(Number(e.target.value))} />
            </label>
            <label className="field">
              <span>Weak Chapters</span>
              <input value={weakAreas} onChange={(e) => setWeakAreas(e.target.value)} placeholder="e.g., Recursion, SQL Joins" />
            </label>
            <button className="btn btn-primary" onClick={generateStudyPlan} disabled={planLoading}>
              {planLoading ? <Loader2 size={16} className="spin" /> : <Wand2 size={16} />}
              {planLoading ? 'Building your plan…' : 'Generate Study Plan'}
            </button>
          </div>

          {plan ? (
            <div className="plan-output">
              <div className="card-header-row">
                <span className="muted small-text">Tick off tasks as you complete each session</span>
                <div className="action-group">
                  <button
                    className="btn btn-small btn-ghost"
                    onClick={() => {
                      navigator.clipboard.writeText(plan);
                      showToast('Study plan copied');
                    }}
                  >
                    <Copy size={14} /> Copy
                  </button>
                  <button
                    className="btn btn-small btn-ghost"
                    onClick={() => {
                      const blob = new Blob([plan], { type: 'text/markdown;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'aurore-study-plan.md';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    <Download size={14} /> Download
                  </button>
                </div>
              </div>
              <MarkdownContent>{plan}</MarkdownContent>
            </div>
          ) : (
            <div className="empty-state-large compact-empty">
              <div className="empty-icon-glow">
                <CalendarClock size={34} />
              </div>
              <h3>Your personalized roadmap is one click away</h3>
              <p>Click “Generate Study Plan” above — I’ll use your subjects, upcoming exams, and deadlines to build a realistic day-by-day schedule.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
