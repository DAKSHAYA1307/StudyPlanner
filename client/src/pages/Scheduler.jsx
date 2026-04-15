import { useEffect, useMemo, useState } from 'react';
import API from '../api';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const hours = Array.from({ length: 13 }, (_, i) => 8 + i);

const Scheduler = () => {
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState({ title: '', day: 'Monday', start: '08:00', end: '09:00', color: '#7c3aed', notes: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selected.title) return;
    try {
      const response = await API.post('/events', selected);
      setEvents((prev) => [...prev, response.data]);
      setSelected({ title: '', day: 'Monday', start: '08:00', end: '09:00', color: '#7c3aed', notes: '' });
    } catch (err) {
      setError('Failed to add event');
    }
  };

  const eventMap = useMemo(() => {
    return events.reduce((acc, event) => {
      acc[`${event.day}-${event.start}`] = event;
      return acc;
    }, {});
  }, [events]);

  return (
    <div className="panel scheduler-panel">
      <div className="section-header">
        <h1>Weekly Scheduler</h1>
        <p>Plan your week with time slots from 8am to 8pm.</p>
      </div>
      {loading ? (
        <div className="loader">Loading schedule...</div>
      ) : error ? (
        <p className="error-text">{error}</p>
      ) : (
        <>
          <div className="week-grid">
            <div className="grid-header"></div>
            {days.map((day) => <div key={day} className="grid-header">{day}</div>)}
            {hours.map((hour) => (
              <div key={`row-${hour}`} className="grid-row">
                <div className="grid-time">{hour}:00</div>
                {days.map((day) => {
                  const key = `${day}-${hour.toString().padStart(2, '0')}:00`;
                  const event = eventMap[key];
                  return (
                    <div key={key} className="grid-cell">
                      {event ? <div className="event-pill" style={{ background: event.color }}>{event.title}</div> : <span className="muted">Free</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <form className="form-card" onSubmit={handleAdd}>
            <h2>Add Event</h2>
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
            <button className="button">Save event</button>
          </form>
        </>
      )}
    </div>
  );
};

export default Scheduler;
