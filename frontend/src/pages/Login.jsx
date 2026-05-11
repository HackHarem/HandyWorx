import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth } from '../api';
import logoPng from '../../imgs/logo.png';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await auth.login(email.trim(), password);
      login(data);
      const dash =
        data.user.role === 'Admin'
          ? '/admin'
          : data.user.role === 'ServiceProvider'
            ? '/provider'
            : '/client';
      navigate(dash);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '420px', margin: '0 auto', padding: '3rem 1rem' }}>
      {loading && (
        <div className="login-loading-overlay" role="dialog" aria-modal="true" aria-label="Signing in">
          <div className="login-loading-modal">
            <div className="login-loading-logo" aria-hidden="true">
              <img src={logoPng} alt="" />
            </div>
            <div className="login-loading-spinner" aria-hidden="true" />
            <div className="login-loading-text">Signing you in...</div>
          </div>
        </div>
      )}
      <h1 style={{ marginBottom: '0.5rem' }}>Sign in</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Use your email to access your account.
      </p>
      <form onSubmit={handleSubmit} className="card">
        {error && (
          <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
          />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="current-password"
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
      <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Don't have an account? <Link to="/register">Register</Link>
      </p>
    </div>
  );
}
