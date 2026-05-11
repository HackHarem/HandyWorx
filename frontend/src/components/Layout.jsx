import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoPng from '../../imgs/logo.png';

export default function Layout({ children, theme = 'dark', onToggleTheme }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showWelcomeToast, setShowWelcomeToast] = useState(false);
  const prevUserRef = useRef(null);
  const didInitRef = useRef(false);
  const routeLoaderInitRef = useRef(false);
  const prevPathRef = useRef(location.pathname);
  const [showRouteLoading, setShowRouteLoading] = useState(true);

  // Show loader first on initial site load (before the landing/dashboard content).
  useEffect(() => {
    const t = window.setTimeout(() => setShowRouteLoading(false), 850);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    // Show loader only on navigation (not on initial render).
    if (!routeLoaderInitRef.current) {
      routeLoaderInitRef.current = true;
      prevPathRef.current = location.pathname;
      return;
    }

    if (location.pathname !== prevPathRef.current) {
      setShowRouteLoading(true);
      const t = window.setTimeout(() => setShowRouteLoading(false), 850);
      prevPathRef.current = location.pathname;
      return () => window.clearTimeout(t);
    }

    return undefined;
  }, [location.pathname]);

  useEffect(() => {
    if (!didInitRef.current) {
      didInitRef.current = true;
      prevUserRef.current = user;
      return;
    }

    const prev = prevUserRef.current;
    if (!prev && user) setShowWelcomeToast(true);
    prevUserRef.current = user;
  }, [user]);

  useEffect(() => {
    if (!showWelcomeToast) return undefined;
    const t = window.setTimeout(() => setShowWelcomeToast(false), 3500);
    return () => window.clearTimeout(t);
  }, [showWelcomeToast]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const dashPath = user
    ? user.role === 'Admin'
      ? '/admin'
      : user.role === 'ServiceProvider'
        ? '/provider'
        : '/client'
    : '/';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {showRouteLoading && (
        <div className="login-loading-overlay" role="dialog" aria-modal="true" aria-label="Loading">
          <div className="login-loading-modal">
            <div className="login-loading-logo" aria-hidden="true">
              <img src={logoPng} alt="" />
            </div>
            <div className="login-loading-spinner" aria-hidden="true" />
            <div className="login-loading-text">Loading...</div>
          </div>
        </div>
      )}
      <header className="site-ribbon-wrap">
        <div className="site-ribbon-strip" />
        {location.pathname !== '/' && (
          <Link to={dashPath} className="ribbon-float-logo" aria-label="Handy Worx Home">
            <img src={logoPng} alt="Handy Worx" className="ribbon-logo-img" />
          </Link>
        )}
        <div className="site-ribbon glass-header">
          <nav className="ribbon-nav">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>

            {user ? (
              <>
                {user.avatarUrl && (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '1px solid var(--glass-border)',
                    }}
                  />
                )}
                <span className="ribbon-user-info">
                  {user.fullName} ({user.role})
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm brother-signature-font">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm brother-signature-font">
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      {showWelcomeToast && user && (
        <div className="welcome-toast" role="status" aria-live="polite">
          <strong>Welcome</strong>
          <span style={{ marginLeft: '0.25rem' }}>{user.fullName || user.email || 'to Handy Worx'}</span>
        </div>
      )}
      <main style={{ flex: 1, padding: '1.5rem' }}>
        {children}
      </main>
    </div>
  );
}
