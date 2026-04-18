import { useEffect, useMemo, useRef, useState } from 'react';
import API from '../api';

const presets = [
  { key: 'work', label: 'Work', minutes: 25 },
  { key: 'short-break', label: 'Short Break', minutes: 5 },
  { key: 'long-break', label: 'Long Break', minutes: 15 }
];

const RECENT_LIMIT = 8;
const EVENT_LIMIT = 20;

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

const formatDateTime = (isoValue) => {
  if (!isoValue) return '--';
  return new Date(isoValue).toLocaleString();
};

const resolveMode = (modeValue) => {
  const found = presets.find((item) => item.key === modeValue?.key);
  if (found) {
    return { ...found, label: modeValue?.label || found.label, minutes: modeValue?.minutes || found.minutes };
  }
  return {
    key: modeValue?.key || presets[0].key,
    label: modeValue?.label || presets[0].label,
    minutes: modeValue?.minutes || presets[0].minutes
  };
};

const Pomodoro = () => {
  const [mode, setMode] = useState(presets[0]);
  const [seconds, setSeconds] = useState(presets[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [deadlineTs, setDeadlineTs] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);
  const [eventLog, setEventLog] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [task, setTask] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const completingRef = useRef(false);

  const targetSeconds = mode.minutes * 60;

  const applyServerState = (data) => {
    const nextMode = resolveMode(data.mode);
    setMode(nextMode);
    setRunning(Boolean(data.running));
    setDeadlineTs(data.deadlineAt ? new Date(data.deadlineAt).getTime() : null);
    setSeconds(Number.isFinite(data.remainingSeconds) ? data.remainingSeconds : (data.secondsRemaining || nextMode.minutes * 60));
    setRecentSessions((data.recentSessions || []).slice(0, RECENT_LIMIT).map((entry, index) => ({ ...entry, id: entry.id || `${entry.finishedAt}-${index}` })));
    setEventLog((data.eventLog || []).slice(0, EVENT_LIMIT).map((entry, index) => ({ ...entry, id: entry.id || `${entry.at}-${index}` })));
    setActiveSession(data.activeSession || null);
    if (data.activeSession?.task) {
      setTask(data.activeSession.task);
    }
  };

  const fetchPomodoroState = async () => {
    try {
      setError('');
      const response = await API.get('/pomodoro');
      applyServerState(response.data);
    } catch (err) {
      setError('Unable to load pomodoro state');
    } finally {
      setLoading(false);
    }
  };

  const cycleMode = () => {
    const currentIndex = presets.findIndex((item) => item.key === mode.key);
    return presets[(currentIndex + 1) % presets.length];
  };

  useEffect(() => {
    fetchPomodoroState();
  }, []);

  const completeSession = async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    try {
      const response = await API.post('/pomodoro/complete');
      applyServerState(response.data);
    } catch (err) {
      setError('Failed to complete session');
    } finally {
      completingRef.current = false;
    }
  };

  useEffect(() => {
    if (!running || !deadlineTs) return;

    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadlineTs - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        setRunning(false);
        setDeadlineTs(null);
        completeSession();
      }
    }, 250);

    return () => clearInterval(timer);
  }, [running, deadlineTs]);

  const toggleTimer = async () => {
    if (running) {
      try {
        setError('');
        const response = await API.post('/pomodoro/pause');
        applyServerState(response.data);
      } catch (err) {
        setError('Failed to pause timer');
      }
      return;
    }

    try {
      setError('');
      let response;
      if (activeSession && seconds > 0 && seconds < targetSeconds) {
        response = await API.post('/pomodoro/resume');
      } else {
        response = await API.post('/pomodoro/start', {
          mode,
          task: task.trim(),
          seconds: seconds > 0 ? seconds : targetSeconds
        });
      }
      applyServerState(response.data);
    } catch (err) {
      setError('Failed to start timer');
    }
  };

  const handleReset = async () => {
    try {
      setError('');
      const response = await API.post('/pomodoro/reset');
      applyServerState(response.data);
    } catch (err) {
      setError('Failed to reset timer');
    }
  };

  const handleSkip = async () => {
    const next = cycleMode();
    try {
      setError('');
      const response = await API.post('/pomodoro/skip', { nextMode: next });
      applyServerState(response.data);
      setTask('');
    } catch (err) {
      setError('Failed to skip mode');
    }
  };

  const switchMode = async (nextMode) => {
    if (nextMode.key === mode.key) return;
    try {
      setError('');
      const response = await API.post('/pomodoro/mode', { mode: nextMode });
      applyServerState(response.data);
    } catch (err) {
      setError('Failed to switch mode');
    }
  };

  const ringStyle = useMemo(() => ({
    '--progress': `${(seconds / targetSeconds) * 100}%`
  }), [seconds, targetSeconds]);

  const completionPct = useMemo(() => {
    const elapsed = targetSeconds - seconds;
    return Math.min(100, Math.max(0, Math.round((elapsed / targetSeconds) * 100)));
  }, [seconds, targetSeconds]);

  return (
    <div className="panel pomodoro-panel">
      <div className="section-header">
        <h1>Pomodoro Timer</h1>
        <p>Use focused work segments and breaks to stay productive.</p>
      </div>
      {error ? <p className="error-text">{error}</p> : null}
      {loading ? (
        <div className="loader">Loading timer...</div>
      ) : (
      <div className="pomodoro-grid">
        <div className="timer-card pomodoro-main-card">
          <div className="timer-ring" style={ringStyle}>
            <div className="timer-display">{formatTime(seconds)}</div>
          </div>
          <div className="pomodoro-status-row">
            <span className={`pomodoro-status-pill ${running ? 'active' : ''}`}>{running ? 'Running' : 'Paused'}</span>
            <span className="pomodoro-status-pill">{mode.label}</span>
            <span className="pomodoro-status-pill">{completionPct}% done</span>
          </div>
          <div className="timer-actions">
            <button className="button" onClick={toggleTimer}>{running ? 'Pause' : 'Play'}</button>
            <button className="button secondary" onClick={handleReset}>Reset</button>
            <button className="button secondary" onClick={handleSkip}>Skip</button>
          </div>
          <div className="pomodoro-task-wrap">
            <label htmlFor="pomodoro-task-input">Task</label>
            <input
              id="pomodoro-task-input"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="Task label"
            />
          </div>
        </div>

        <div className="preset-card pomodoro-side-stack">
          <h2>Modes</h2>
          <div className="preset-list pomodoro-mode-list">
            {presets.map((item) => (
              <button key={item.key} className={`preset-button ${item.key === mode.key ? 'active' : ''}`} onClick={() => switchMode(item)}>{item.label}</button>
            ))}
          </div>

          <div className="session-log">
            <h3>Active Sessions</h3>
            <div className="session-entry">
              <strong>{mode.label} • {running ? 'Running' : activeSession ? 'Paused' : 'Idle'}</strong>
              <span>Task: {activeSession?.task || task || 'No task set'}</span>
              <span>Started: {activeSession ? formatDateTime(activeSession.startedAt) : '--'}</span>
              <span>Progress: {completionPct}%</span>
              <span>Remaining: {formatTime(seconds)}</span>
            </div>
          </div>

          <div className="session-log">
            <h3>Recent Sessions</h3>
            {recentSessions.length ? recentSessions.map((entry) => (
              <div key={entry.id} className="session-entry">
                <strong>{entry.mode}</strong>
                <span>{entry.task || 'No task'} • {Math.round(entry.durationSeconds / 60)} min</span>
                <span>Finished: {formatDateTime(entry.finishedAt)}</span>
              </div>
            )) : <p className="muted">No completed sessions yet.</p>}
          </div>

          <div className="session-log">
            <h3>Event Log</h3>
            {eventLog.length ? eventLog.map((entry) => (
              <div key={entry.id} className="session-entry">
                <strong>{entry.type}</strong>
                <span>{entry.message}</span>
                <span>{formatDateTime(entry.at)}</span>
              </div>
            )) : <p className="muted">No events recorded yet.</p>}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

export default Pomodoro;
