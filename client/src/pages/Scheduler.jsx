import { useEffect, useMemo, useState } from 'react';
import API from '../api';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dayOrder = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6, Sunday: 7 };
const hours = Array.from({ length: 13 }, (_, i) => 8 + i);
const dayToOffset = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6 };

const getWeekStart = (date = new Date()) => {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const formatDate = (date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const getDayDate = (weekStart, day) => {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + (dayToOffset[day] ?? 0));
  return date;
};

const nextHour = (time) => {
  const [h] = String(time || '08:00').split(':').map(Number);
  const hour = Number.isNaN(h) ? 8 : Math.min(h + 1, 21);
  return `${hour.toString().padStart(2, '0')}:00`;
};

const toMinutes = (time) => {
  const [h = 0, m = 0] = String(time || '').split(':').map(Number);
  return h * 60 + m;
};

const overlaps = (left, right) => toMinutes(left.start) < toMinutes(right.end) && toMinutes(left.end) > toMinutes(right.start);

const isStartSlot = (event, start) => String(event.start || '') === String(start || '');

const padHour = (hour) => `${hour.toString().padStart(2, '0')}:00`;

const Scheduler = () => {
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState({ title: '', day: 'Monday', start: '08:00', end: '09:00', color: '#7c3aed', notes: '' });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const weekStart = useMemo(() => getWeekStart(), []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await API.get('/events');
      setEvents(response.data);
    } catch (err) {
      setError('Could not load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const resetForm = (day = 'Monday', start = '08:00') => {
    setSelected({ title: '', day, start, end: nextHour(start), color: '#7c3aed', notes: '' });
    setEditingId(null);
  };

  const hasConflict = (candidate, excludeId = null) => {
    return events.some((event) => {
      if (excludeId && event._id === excludeId) return false;
      if (event.day !== candidate.day) return false;
      return overlaps(candidate, event);
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!selected.title.trim()) {
      setError('Please add a title for your event');
      return;
    }
    if (toMinutes(selected.end) <= toMinutes(selected.start)) {
      setError('End time must be later than start time');
      return;
    }
    if (hasConflict(selected, editingId)) {
      setError('This event overlaps another event on the same day');
      return;
    }

    const payload = {
      ...selected,
      title: selected.title.trim(),
      notes: selected.notes.trim()
    };

    try {
      if (editingId) {
        const response = await API.put(`/events/${editingId}`, payload);
        setEvents((prev) => prev.map((item) => (item._id === editingId ? response.data : item)));
      } else {
        const response = await API.post('/events', payload);
        setEvents((prev) => [...prev, response.data]);
      }
      resetForm(selected.day, selected.start);
    } catch (err) {
      setError(editingId ? 'Failed to update event' : 'Failed to add event');
    }
  };

  const eventMap = useMemo(() => {
    return events.reduce((acc, event) => {
      if (!acc[event.day]) acc[event.day] = [];
      acc[event.day].push(event);
      return acc;
    }, { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [], Saturday: [], Sunday: [] });
  }, [events]);

  const weekLabel = useMemo(() => {
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 6);
    return `${formatDate(weekStart)} - ${formatDate(end)}`;
  }, [weekStart]);

  const dayHeaders = useMemo(() => {
    return days.map((day) => ({
      day,
      date: getDayDate(weekStart, day)
    }));
  }, [weekStart]);

  const slotMap = useMemo(() => {
    return hours.reduce((acc, hour) => {
      acc[hour] = days.reduce((dayAcc, day) => {
        const start = padHour(hour);
        const end = `${String(hour + 1).padStart(2, '0')}:00`;
        const matches = (eventMap[day] || []).filter((event) => overlaps({ start, end }, event));
        dayAcc[day] = matches;
        return dayAcc;
      }, {});
      return acc;
    }, {});
  }, [eventMap]);

  const upcomingEvents = useMemo(() => {
    return [...events]
      .sort((a, b) => {
        const dayDiff = (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
        if (dayDiff !== 0) return dayDiff;
        return String(a.start || '').localeCompare(String(b.start || ''));
      })
      .slice(0, 8);
  }, [events]);

  const selectSlot = (day, start) => {
    setSelected((prev) => ({ ...prev, day, start, end: nextHour(start) }));
    setEditingId(null);
    setError('');
  };

  const onSelectEvent = (event) => {
    setSelected({
      title: event.title || '',
      day: event.day || 'Monday',
      start: event.start || '08:00',
      end: event.end || '09:00',
      color: event.color || '#7c3aed',
      notes: event.notes || ''
    });
    setEditingId(event._id || event.id);
    setError('');
  };

  const removeEvent = async (id) => {
    try {
      await API.delete(`/events/${id}`);
      setEvents((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError('Failed to delete event');
    }
  };

  return (
    <div className="panel scheduler-panel">
      <div className="section-header">
        <h1>Weekly Scheduler</h1>
        <p>Old block-style weekly view. Click a block to prefill the form, then save your class, study block, or task.</p>
      </div>
      {loading ? (
        <div className="loader">Loading schedule...</div>
      ) : (
        <div className="scheduler-layout">
          {error ? <p className="error-text">{error}</p> : null}
          <div className="scheduler-board-title">
            <div>
              <strong>Calendar Week View</strong>
              <span> {weekLabel}</span>
            </div>
            <span>Tap any block to schedule or edit an event</span>
          </div>
          <div className="scheduler-grid-wrap">
            <div className="week-grid">
              <div className="grid-header"></div>
              {dayHeaders.map(({ day, date }) => (
                <div key={day} className="grid-header">
                  <div>{day}</div>
                  <div className="scheduler-header-date">{formatDate(date)}</div>
                </div>
              ))}
              {hours.map((hour) => (
                <div key={`row-${hour}`} className="scheduler-row">
                  <div className="grid-time">{hour}:00</div>
                  {days.map((day) => {
                    const start = padHour(hour);
                    const cellEvents = slotMap[hour][day] || [];
                    const startingEvents = cellEvents.filter((event) => isStartSlot(event, start));
                    const active = selected.day === day && selected.start === start;
                    return (
                      <button
                        key={`${day}-${start}`}
                        type="button"
                        className={`grid-cell slot-button ${active ? 'active' : ''}`}
                        onClick={() => selectSlot(day, start)}
                        title={`Add event on ${day} at ${start}`}
                      >
                        {startingEvents.length ? (
                          <>
                            <div className="event-pill" style={{ background: startingEvents[0].color || '#7c3aed' }}>{startingEvents[0].title}</div>
                            {startingEvents.length > 1 ? <span className="muted">+{startingEvents.length - 1} more</span> : null}
                          </>
                        ) : cellEvents.length ? (
                          <span className="muted">Continues</span>
                        ) : (
                          <span className="muted">Free</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <form className="form-card" onSubmit={handleSave}>
            <h2>{editingId ? 'Edit Event' : 'Plan Event'}</h2>
            <p className="muted">Tip: click and drag on the calendar to prefill the time.</p>
            <input placeholder="Title" value={selected.title} onChange={(e) => setSelected((s) => ({ ...s, title: e.target.value }))} />
            <div className="field-row">
              <select value={selected.day} onChange={(e) => setSelected((s) => ({ ...s, day: e.target.value }))}>
                {days.map((day) => <option key={day} value={day}>{day}</option>)}
              </select>
              <input type="time" value={selected.start} onChange={(e) => setSelected((s) => ({ ...s, start: e.target.value }))} />
              <input type="time" value={selected.end} onChange={(e) => setSelected((s) => ({ ...s, end: e.target.value }))} />
            </div>
            <div className="field-row">
              <input type="color" value={selected.color} onChange={(e) => setSelected((s) => ({ ...s, color: e.target.value }))} />
              <input placeholder="Notes" value={selected.notes} onChange={(e) => setSelected((s) => ({ ...s, notes: e.target.value }))} />
            </div>
            <div className="scheduler-form-actions">
              <button className="button" type="submit">{editingId ? 'Update event' : 'Save event'}</button>
              {editingId ? (
                <button className="button secondary" type="button" onClick={() => resetForm(selected.day, selected.start)}>Cancel edit</button>
              ) : null}
            </div>
          </form>

          <div className="scheduler-side-card">
            <h2>Upcoming Events</h2>
            {upcomingEvents.length ? (
              <div className="scheduler-events-list">
                {upcomingEvents.map((event) => (
                  <div key={event._id} className="scheduler-event-row">
                    <div>
                      <strong>{event.title}</strong>
                      <p className="muted">{event.day} · {event.start} - {event.end}</p>
                    </div>
                    <div className="scheduler-event-actions">
                      <button
                        type="button"
                        className="button small"
                        onClick={() => onSelectEvent(event)}
                      >Edit</button>
                      <button
                        type="button"
                        className="button small secondary"
                        onClick={() => removeEvent(event._id)}
                      >Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">No events yet. Select a slot and add your first event.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Scheduler;
