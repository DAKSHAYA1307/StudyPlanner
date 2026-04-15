import { useEffect, useState } from 'react';
import API from '../api';

const priorityClass = (prio) => ({ high: 'badge-high', medium: 'badge-medium', low: 'badge-low' }[prio] || 'badge-medium');

const Reminders = () => {
  const [reminders, setReminders] = useState([]);
  const [form, setForm] = useState({ title: '', date: '', time: '', priority: 'medium', category: 'General' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getReminders = async () => {
    try {
      setLoading(true);
      const response = await API.get('/reminders');
      setReminders(response.data);
    } catch (err) {
      setError('Unable to load reminders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { getReminders(); }, []);

  const addReminder = async (e) => {
    e.preventDefault();
    try {
      const response = await API.post('/reminders', form);
      setReminders((prev) => [response.data, ...prev]);
      setForm({ title: '', date: '', time: '', priority: 'medium', category: 'General' });
    } catch (err) {
      setError('Failed to add reminder');
    }
  };

  const toggleDone = async (item) => {
    try {
      const response = await API.put(`/reminders/${item._id}`, { done: !item.done });
      setReminders((prev) => prev.map((rem) => (rem._id === item._id ? response.data : rem)));
    } catch (err) {
      setError('Update failed');
    }
  };

  const deleteReminder = async (id) => {
    try {
      await API.delete(`/reminders/${id}`);
      setReminders((prev) => prev.filter((rem) => rem._id !== id));
    } catch (err) {
      setError('Delete failed');
    }
  };

  return (
    <div className="panel reminders-panel">
      <h1>Reminders</h1>
      <form className="form-card" onSubmit={addReminder}>
        <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Title" />
        <div className="field-row">
          <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          <input type="time" value={form.time} onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))} />
        </div>
        <div className="field-row">
          <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Category" />
        </div>
        <button className="button">Add reminder</button>
      </form>
      {error && <p className="error-text">{error}</p>}
      {loading ? (
        <div className="loader">Loading reminders...</div>
      ) : (
        <div className="list-card">
          {reminders.map((item) => (
            <div key={item._id} className={`reminder-item ${item.done ? 'done' : ''}`}>
              <div>
                <span className={`badge ${priorityClass(item.priority)}`}>{item.priority}</span>
                <strong>{item.title}</strong>
                <small>{item.category} · {new Date(item.date).toLocaleDateString()} {item.time}</small>
              </div>
              <div className="reminder-actions">
                <button className="button small" onClick={() => toggleDone(item)}>{item.done ? 'Undo' : 'Done'}</button>
                <button className="button small secondary" onClick={() => deleteReminder(item._id)}>Delete</button>
              </div>
            </div>
          ))}
          {!reminders.length && <p className="muted">No reminders yet.</p>}
        </div>
      )}
    </div>
  );
};

export default Reminders;
