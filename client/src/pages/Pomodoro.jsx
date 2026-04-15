import { useEffect, useMemo, useState } from 'react';

const presets = [
  { label: 'Work', minutes: 25 },
  { label: 'Short Break', minutes: 5 },
  { label: 'Long Break', minutes: 15 }
];

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

const Pomodoro = () => {
  const [mode, setMode] = useState(presets[0]);
  const [seconds, setSeconds] = useState(presets[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [sessionLog, setSessionLog] = useState([]);
  const [task, setTask] = useState('');

  useEffect(() => {
    setSeconds(mode.minutes * 60);
  }, [mode]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSeconds((current) => {
        if (current <= 1) {
          setRunning(false);
          setSessionLog((prev) => [{ label: mode.label, task, finishedAt: new Date().toLocaleTimeString() }, ...prev]);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, mode, task]);

  const ringStyle = useMemo(() => ({
    '--progress': `${(seconds / (mode.minutes * 60)) * 100}%`
  }), [seconds, mode]);

  return (
    <div className="panel pomodoro-panel">
      <div className="section-header">
        <h1>Pomodoro Timer</h1>
        <p>Use focused work segments and breaks to stay productive.</p>
      </div>
      <div className="pomodoro-grid">
        <div className="timer-card">
          <div className="timer-ring" style={ringStyle}>
            <div className="timer-display">{formatTime(seconds)}</div>
          </div>
          <div className="timer-actions">
            <button className="button" onClick={() => setRunning((s) => !s)}>{running ? 'Pause' : 'Play'}</button>
            <button className="button secondary" onClick={() => { setRunning(false); setSeconds(mode.minutes * 60); }}>Reset</button>
            <button className="button secondary" onClick={() => { const next = presets[(presets.indexOf(mode) + 1) % presets.length]; setMode(next); setRunning(false); }}>{'Skip'}</button>
          </div>
          <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Task label" />
        </div>
        <div className="preset-card">
          <h2>Modes</h2>
          <div className="preset-list">
            {presets.map((item) => (
              <button key={item.label} className={`preset-button ${item.label === mode.label ? 'active' : ''}`} onClick={() => setMode(item)}>{item.label}</button>
            ))}
          </div>
          <div className="session-log">
            <h3>Session log</h3>
            {sessionLog.length ? sessionLog.map((entry, idx) => (
              <div key={idx} className="session-entry">
                <strong>{entry.label}</strong>
                <span>{entry.task || 'No task'} · {entry.finishedAt}</span>
              </div>
            )) : <p className="muted">No sessions yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pomodoro;
