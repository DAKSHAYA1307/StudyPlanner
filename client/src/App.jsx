import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom';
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
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isPomodoroPage = location.pathname === '/pomodoro';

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
        <nav className="top-nav">
          {user ? (
            <>
              <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Dashboard</NavLink>
              <NavLink to="/pomodoro" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Pomodoro</NavLink>
              <NavLink to="/scheduler" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Scheduler</NavLink>
              <NavLink to="/reminders" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Reminders</NavLink>
              <NavLink to="/notes" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Notes</NavLink>
              <button className="button small" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            !isAuthPage && (
              <>
                <NavLink to="/login" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Login</NavLink>
                <NavLink to="/register" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Register</NavLink>
              </>
            )
          )}
        </nav>
      </header>

      <main className={`page-container ${isPomodoroPage ? 'page-container-wide' : ''}`}>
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
