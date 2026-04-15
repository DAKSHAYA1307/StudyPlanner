import { useEffect, useState } from 'react';
import API from '../api';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const [stats, setStats] = useState({ reminders: 0, notes: 0, events: 0 });
  const [focusTime, setFocusTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [reminders, notes, events] = await Promise.all([
          API.get('/reminders'),
          API.get('/notes'),
          API.get('/events')
        ]);
        setStats({ reminders: reminders.data.length, notes: notes.data.length, events: events.data.length });
        const todayEvents = events.data.filter((event) => ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].includes(event.day));
        setFocusTime(todayEvents.length * 25);
      } catch (err) {
        setError('Unable to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="panel dashboard-panel">
      <h1>Dashboard</h1>
      {loading ? (
        <div className="loader">Loading dashboard...</div>
      ) : error ? (
        <p className="error-text">{error}</p>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <p>Focus minutes scheduled</p>
              <strong>{focusTime}</strong>
            </div>
            <div className="stat-card">
              <p>Open reminders</p>
              <strong>{stats.reminders}</strong>
            </div>
            <div className="stat-card">
              <p>Notes saved</p>
              <strong>{stats.notes}</strong>
            </div>
            <div className="stat-card">
              <p>Events this week</p>
              <strong>{stats.events}</strong>
            </div>
          </div>
          <div className="quick-links">
            <Link className="card-link" to="/pomodoro">Pomodoro Timer</Link>
            <Link className="card-link" to="/scheduler">Weekly Scheduler</Link>
            <Link className="card-link" to="/reminders">Reminders</Link>
            <Link className="card-link" to="/notes">Notes Organizer</Link>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
