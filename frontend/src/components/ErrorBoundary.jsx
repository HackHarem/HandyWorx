import React from 'react';

export default class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '2rem',
          fontFamily: 'system-ui, sans-serif',
          color: '#e6edf3',
          background: '#0c0f14',
          minHeight: '100vh',
          maxWidth: '600px',
          margin: '0 auto',
        }}>
          <h1 style={{ color: '#ef4444' }}>Something went wrong</h1>
          <p>Open the browser console (F12) for details.</p>
          <pre style={{ background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '8px', overflow: 'auto' }}>
            {this.state.error?.message || String(this.state.error)}
          </pre>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, error: null })}
            style={{ padding: '0.5rem 1rem', cursor: 'pointer', marginTop: '1rem' }}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
