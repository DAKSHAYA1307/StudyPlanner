import { useEffect, useMemo, useState } from 'react';
import API from '../api';
import { Link } from 'react-router-dom';

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const monthWeekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const jsDayToName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pomodoroModes = [
  { key: 'work', label: 'Work', minutes: 25 },
  { key: 'short-break', label: 'Short Break', minutes: 5 },
  { key: 'long-break', label: 'Long Break', minutes: 15 }
];

const toDateTime = (dateValue, timeValue = '00:00') => {
  if (!dateValue) return null;
  const raw = `${dateValue}T${timeValue}`;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatSeconds = (value) => {
  const safe = Math.max(0, Number(value) || 0);
  const mins = Math.floor(safe / 60).toString().padStart(2, '0');
  const secs = (safe % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

const Dashboard = () => {
  const [reminders, setReminders] = useState([]);
  const [notes, setNotes] = useState([]);
  const [events, setEvents] = useState([]);
  const [pomodoro, setPomodoro] = useState({
    mode: { key: 'work', label: 'Work', minutes: 25 },
    running: false,
    remainingSeconds: 1500,
    deadlineAt: null,
    activeSession: null
  });
  const [pomodoroSeconds, setPomodoroSeconds] = useState(1500);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const applyPomodoroState = (data) => {
    setPomodoro({
      mode: data.mode || { key: 'work', label: 'Work', minutes: 25 },
      running: Boolean(data.running),
      remainingSeconds: Number.isFinite(data.remainingSeconds) ? data.remainingSeconds : (data.secondsRemaining || 1500),
      deadlineAt: data.deadlineAt || null,
      activeSession: data.activeSession || null
    });
    setPomodoroSeconds(Number.isFinite(data.remainingSeconds) ? data.remainingSeconds : (data.secondsRemaining || 1500));
  };

  const fetchPomodoroState = async () => {
    const response = await API.get('/pomodoro');
    applyPomodoroState(response.data);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [remindersResult, notesResult, eventsResult, pomodoroResult] = await Promise.allSettled([
          API.get('/reminders'),
          API.get('/notes'),
          API.get('/events'),
          fetchPomodoroState()
        ]);

        if (remindersResult.status === 'fulfilled') {
          setReminders(remindersResult.value.data || []);
        }
        if (notesResult.status === 'fulfilled') {
          setNotes(notesResult.value.data || []);
        }
        if (eventsResult.status === 'fulfilled') {
          setEvents(eventsResult.value.data || []);
        }

        const criticalFailure = [remindersResult, notesResult, eventsResult].every((item) => item.status === 'rejected');
        if (criticalFailure) {
          setError('Unable to load dashboard');
        }

        if (pomodoroResult.status === 'rejected') {
          console.warn('Pomodoro state load failed on dashboard preview');
        }
      } catch (err) {
        setError('Unable to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (!pomodoro.running || !pomodoro.deadlineAt) {
      setPomodoroSeconds(pomodoro.remainingSeconds);
      return;
    }

    const deadline = new Date(pomodoro.deadlineAt).getTime();
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setPomodoroSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        setPomodoro((prev) => ({ ...prev, running: false, remainingSeconds: 0, deadlineAt: null }));
      }
    }, 250);

    return () => clearInterval(timer);
  }, [pomodoro.running, pomodoro.deadlineAt, pomodoro.remainingSeconds]);

  useEffect(() => {
    const syncTimer = setInterval(() => {
      fetchPomodoroState().catch(() => {});
    }, 15000);
    return () => clearInterval(syncTimer);
  }, []);

  const metrics = useMemo(() => {
    const pendingReminders = reminders.filter((item) => !item.done);
    const completedReminders = reminders.filter((item) => item.done);
    const highPriorityOpen = pendingReminders.filter((item) => item.priority === 'high');
    return {
      focusMinutes: events.length * 25,
      openReminders: pendingReminders.length,
      completedReminders: completedReminders.length,
      highPriorityOpen: highPriorityOpen.length,
      notesSaved: notes.length,
      eventsThisWeek: events.length
    };
  }, [reminders, notes, events]);

  const nextReminders = useMemo(() => {
    return reminders
      .filter((item) => !item.done)
      .map((item) => ({ ...item, dt: toDateTime(item.date, item.time) }))
      .sort((a, b) => {
        const aTime = a.dt ? a.dt.getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.dt ? b.dt.getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      })
      .slice(0, 3);
  }, [reminders]);

  const eventsByDay = useMemo(() => {
    const grouped = weekDays.reduce((acc, day) => ({ ...acc, [day]: [] }), {});
    events.forEach((event) => {
      if (!grouped[event.day]) return;
      grouped[event.day].push(event);
    });
    Object.keys(grouped).forEach((day) => {
      grouped[day].sort((a, b) => {
        const startDiff = (a.start || '').localeCompare(b.start || '');
        if (startDiff !== 0) return startDiff;
        return (a.end || '').localeCompare(b.end || '');
      });
    });
    return grouped;
  }, [events]);

  const recentNotes = useMemo(() => {
    return [...notes]
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
      .slice(0, 3);
  }, [notes]);

  const miniMonthCalendar = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const startOffset = firstOfMonth.getDay();

    const cells = Array.from({ length: 42 }, (_, index) => {
      let dayNumber;
      let monthOffset = 0;

      if (index < startOffset) {
        dayNumber = prevMonthDays - startOffset + index + 1;
        monthOffset = -1;
      } else if (index < startOffset + daysInMonth) {
        dayNumber = index - startOffset + 1;
      } else {
        dayNumber = index - (startOffset + daysInMonth) + 1;
        monthOffset = 1;
      }

      const cellDate = new Date(year, month + monthOffset, dayNumber);
      const dayName = jsDayToName[cellDate.getDay()];
      const dayEvents = eventsByDay[dayName] || [];
      const colors = Array.from(new Set(dayEvents.map((event) => event.color || '#7c3aed'))).slice(0, 3);
      const isCurrentMonth = monthOffset === 0;
      const isToday =
        isCurrentMonth &&
        dayNumber === now.getDate() &&
        month === now.getMonth() &&
        year === now.getFullYear();

      return {
        key: `${cellDate.toISOString()}-${index}`,
        dayNumber,
        isCurrentMonth,
        isToday,
        colors,
        eventCount: dayEvents.length
      };
    });

    return {
      label: now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
      cells
    };
  }, [eventsByDay]);

  const targetSeconds = useMemo(() => (pomodoro.mode?.minutes || 25) * 60, [pomodoro.mode]);

  const completionPct = useMemo(() => {
    const elapsed = targetSeconds - pomodoroSeconds;
    return Math.min(100, Math.max(0, Math.round((elapsed / targetSeconds) * 100)));
  }, [pomodoroSeconds, targetSeconds]);

  const ringStyle = useMemo(() => ({
    '--progress': `${(pomodoroSeconds / targetSeconds) * 100}%`
  }), [pomodoroSeconds, targetSeconds]);

  const cyclePomodoroMode = () => {
    const current = pomodoro.mode?.key || 'work';
    const idx = pomodoroModes.findIndex((item) => item.key === current);
    return pomodoroModes[(idx + 1) % pomodoroModes.length];
  };

  const handlePomodoroToggle = async () => {
    try {
      const response = pomodoro.running
        ? await API.post('/pomodoro/pause')
        : await API.post('/pomodoro/start', {
          mode: pomodoro.mode,
          task: pomodoro.activeSession?.task || '',
          seconds: pomodoroSeconds > 0 ? pomodoroSeconds : targetSeconds
        });
      applyPomodoroState(response.data);
    } catch {
      console.warn('Unable to update pomodoro state from dashboard');
    }
  };

  const handlePomodoroReset = async () => {
    try {
      const response = await API.post('/pomodoro/reset');
      applyPomodoroState(response.data);
    } catch {
      console.warn('Unable to reset pomodoro from dashboard');
    }
  };

  const handlePomodoroSkip = async () => {
    try {
      const nextMode = cyclePomodoroMode();
      const response = await API.post('/pomodoro/skip', { nextMode });
      applyPomodoroState(response.data);
    } catch {
      console.warn('Unable to skip pomodoro mode from dashboard');
    }
  };

  return (
    <div className="panel dashboard-panel">
      <div className="section-header dashboard-headline">
        <h1>Dashboard</h1>
        <p>Your planning cockpit with quick health checks and live previews from every workspace.</p>
      </div>
      {loading ? (
        <div className="loader">Loading dashboard...</div>
      ) : error ? (
        <p className="error-text">{error}</p>
      ) : (
        <>
          <div className="stats-grid dashboard-stats-grid">
            <div className="stat-card">
              <p>Focus Minutes Planned</p>
              <strong>{metrics.focusMinutes}</strong>
              <span className="muted">Based on your weekly events</span>
            </div>
            <div className="stat-card">
              <p>Open Reminders</p>
              <strong>{metrics.openReminders}</strong>
              <span className="muted">{metrics.highPriorityOpen} high priority</span>
            </div>
            <div className="stat-card">
              <p>Notes Saved</p>
              <strong>{metrics.notesSaved}</strong>
              <span className="muted">Keep key topics organized</span>
            </div>
            <div className="stat-card">
              <p>Events This Week</p>
              <strong>{metrics.eventsThisWeek}</strong>
              <span className="muted">{metrics.completedReminders} reminders completed</span>
            </div>
          </div>

          <div className="dashboard-preview-grid">
            <section className="dashboard-preview-card">
              <div className="preview-top">
                <h3>Pomodoro Preview</h3>
                <Link className="preview-link" to="/pomodoro">Open</Link>
              </div>
              <div className="dashboard-pomodoro-card">
                <div className="timer-ring dashboard-timer-ring" style={ringStyle}>
                  <div className="timer-display">{formatSeconds(pomodoroSeconds)}</div>
                </div>
                <div className="pomodoro-status-row">
                  <span className={`pomodoro-status-pill ${pomodoro.running ? 'active' : ''}`}>{pomodoro.running ? 'Running' : 'Paused'}</span>
                  <span className="pomodoro-status-pill">{pomodoro.mode?.label || 'Work'}</span>
                  <span className="pomodoro-status-pill">{completionPct}% done</span>
                </div>
                <div className="timer-actions dashboard-timer-actions">
                  <button className="button" type="button" onClick={handlePomodoroToggle}>{pomodoro.running ? 'Pause' : 'Play'}</button>
                  <button className="button secondary" type="button" onClick={handlePomodoroReset}>Reset</button>
                  <button className="button secondary" type="button" onClick={handlePomodoroSkip}>Skip</button>
                </div>
              </div>
            </section>

            <section className="dashboard-preview-card">
              <div className="preview-top">
                <h3>Scheduler Preview</h3>
                <Link className="preview-link" to="/scheduler">Open</Link>
              </div>
              <div className="mini-month-head">
                <strong>{miniMonthCalendar.label}</strong>
                <span className="muted">{metrics.eventsThisWeek} total events</span>
              </div>
              <div className="mini-month-weekdays">
                {monthWeekDays.map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <div className="mini-month-grid">
                {miniMonthCalendar.cells.map((cell) => (
                  <div key={cell.key} className={`mini-month-cell ${cell.isCurrentMonth ? '' : 'outside'} ${cell.isToday ? 'today' : ''}`}>
                    <span className="mini-month-date">{cell.dayNumber}</span>
                    {cell.colors.length ? (
                      <div className="mini-month-markers">
                        {cell.colors.map((color) => (
                          <span key={`${cell.key}-${color}`} className="mini-month-dot" style={{ backgroundColor: color }} />
                        ))}
                        {cell.eventCount > 3 ? <span className="mini-month-more">+{cell.eventCount - 3}</span> : null}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            <section className="dashboard-preview-card">
              <div className="preview-top">
                <h3>Reminders Preview</h3>
                <Link className="preview-link" to="/reminders">Open</Link>
              </div>
              {nextReminders.length ? (
                <div className="preview-list">
                  {nextReminders.map((item) => (
                    <div key={item._id} className="preview-row">
                      <span>{item.dt ? item.dt.toLocaleString() : 'No due date'}</span>
                      <strong>{item.title}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">No pending reminders.</p>
              )}
            </section>

            <section className="dashboard-preview-card">
              <div className="preview-top">
                <h3>Notes Preview</h3>
                <Link className="preview-link" to="/notes">Open</Link>
              </div>
              {recentNotes.length ? (
                <div className="preview-list">
                  {recentNotes.map((note) => (
                    <div key={note._id} className="preview-row">
                      <span>{new Date(note.updatedAt || note.createdAt).toLocaleDateString()}</span>
                      <strong>{note.title || 'Untitled note'}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">No notes yet.</p>
              )}
            </section>
          </div>

          <div className="quick-links">
            <Link className="card-link" to="/pomodoro">Continue Focus Session</Link>
            <Link className="card-link" to="/scheduler">Review Weekly Plan</Link>
            <Link className="card-link" to="/reminders">Check Pending Tasks</Link>
            <Link className="card-link" to="/notes">Open Study Notes</Link>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
