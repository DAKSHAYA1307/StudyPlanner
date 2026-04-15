import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Pomodoro from './pages/Pomodoro';
import Scheduler from './pages/Scheduler';
import Reminders from './pages/Reminders';
import Notes from './pages/Notes';
import ProtectedRoute from './routes/ProtectedRoute';
import './App.css';

function App() {
  const location = useLocation();
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('studentPlannerUser')) || null);

  useEffect(() => {
    const token = localStorage.getItem('studentPlannerToken');
    if (!token && location.pathname !== '/login' && location.pathname !== '/register') {
      setUser(null);
    }
  }, [location]);

  const handleLogout = () => {
    localStorage.removeItem('studentPlannerToken');
    localStorage.removeItem('studentPlannerUser');
    setUser(null);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">Smart Student Planner</div>
        <nav>
          {user ? (
            <button className="button small" onClick={handleLogout}>Logout</button>
          ) : null}
        </nav>
      </header>

      <main className="page-container">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route element={<ProtectedRoute user={user} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/pomodoro" element={<Pomodoro />} />
            <Route path="/scheduler" element={<Scheduler />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/notes" element={<Notes />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
