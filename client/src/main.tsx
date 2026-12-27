import React, { Component, type ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

class RootErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };
  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err?.message || 'Unexpected error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#160F0B',
            color: '#F5EBDD',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <h1 style={{ fontSize: '28px', color: '#BD8755', marginBottom: '8px' }}>FOOD PLAZA</h1>
          <p style={{ fontSize: '14px', opacity: 0.85, maxWidth: '340px', marginBottom: '16px' }}>
            Something went wrong loading this view ({this.state.message}).
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: '#BD8755',
              color: '#160F0B',
              border: 'none',
              borderRadius: '999px',
              padding: '10px 24px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>,
);
