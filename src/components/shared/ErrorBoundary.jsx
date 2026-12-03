'use client';

import { Component } from 'react';
import { TriangleAlert } from 'lucide-react';

/** Contains a crashing app inside its own window instead of taking down DEV OS. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (process.env.NODE_ENV !== 'production') console.error('[DEV OS] app crashed', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid h-full place-items-center p-8 text-center">
          <div className="max-w-sm">
            <TriangleAlert className="mx-auto mb-3 text-amber-400" size={28} />
            <p className="text-sm font-semibold text-ink">{this.props.label || 'This application'} stopped unexpectedly.</p>
            <p className="mt-1 text-xs text-muted">The rest of DEV OS is unaffected.</p>
            <button
              onClick={() => this.setState({ error: null })}
              className="mt-4 rounded-lg border border-line bg-white/5 px-3 py-1.5 text-xs text-ink hover:bg-white/10"
            >
              Restart app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
