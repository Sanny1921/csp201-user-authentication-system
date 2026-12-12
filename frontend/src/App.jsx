import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user, notice, setNotice } = useAuth();
  const location = useLocation();

  return (
    <div className="page">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">Auth</span>
          <span className="brand-text">User Authentication System</span>
        </Link>
        <nav className="topnav">
          {user ? (
            <span className="topnav-user">Signed in as {user.name}</span>
          ) : (
            <>
              <Link className={location.pathname === '/login' ? 'navlink active' : 'navlink'} to="/login">
                Log in
              </Link>
              <Link className={location.pathname === '/signup' ? 'navlink active' : 'navlink'} to="/signup">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button type="button" className="notice-close" onClick={() => setNotice('')} aria-label="Dismiss">
            &times;
          </button>
        </div>
      )}

      <main className="content">
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Login />} />
        </Routes>
      </main>

      <footer className="footer">
        CSP201 Full Stack Web Development &middot; User Authentication System &middot; React + Express + MongoDB + JWT + bcrypt
      </footer>
    </div>
  );
}
