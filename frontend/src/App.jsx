import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import ProviderDashboard from './pages/ProviderDashboard';
import ClientDashboard from './pages/ClientDashboard';
import PublicHome from './pages/PublicHome';

function PrivateRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container" style={{ padding: '3rem', textAlign: 'center' }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const mosaicRows = [
    [1, 2, 3, 4],
    [3, 2, 4, 1],
    [4, 3, 1, 2],
    [2, 1, 4, 3],
  ];

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('handyworx_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('handyworx_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--bg-scroll-shift', String(window.scrollY || 0));
        raf = 0;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div className="mosaic-bg" aria-hidden="true">
        {mosaicRows.map((row, rowIdx) => (
          <div key={rowIdx} className={`mosaic-row ${rowIdx % 2 === 0 ? 'mosaic-row-ltr' : 'mosaic-row-rtl'}`}>
            {[...row, ...row].map((imgNo, colIdx) => (
              <span
                key={`${rowIdx}-${colIdx}`}
                className={`mosaic-tile mosaic-tile-${imgNo} ${colIdx % 3 === 1 ? 'mosaic-pan-v' : ''}`}
              />
            ))}
          </div>
        ))}
      </div>
      <Routes>
        <Route
          path="/"
          element={
            <Layout
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              <PublicHome />
            </Layout>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/admin/*"
          element={
            <PrivateRoute allowedRoles={['Admin']}>
              <Layout theme={theme} onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
                <AdminDashboard />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/provider/*"
          element={
            <PrivateRoute allowedRoles={['ServiceProvider']}>
              <Layout theme={theme} onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
                <ProviderDashboard />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/client/*"
          element={
            <PrivateRoute allowedRoles={['Client']}>
              <Layout theme={theme} onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
                <ClientDashboard />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
