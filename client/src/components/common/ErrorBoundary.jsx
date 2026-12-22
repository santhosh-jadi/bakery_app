import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-cream-soft px-4 text-center">
          <div className="card max-w-md p-8">
            <AlertTriangle className="mx-auto h-10 w-10 text-bakery-orange" />
            <h1 className="mt-4 text-2xl font-bold text-cocoa">Something went wrong</h1>
            <p className="mt-2 text-sm text-bakery-charcoal/70">
              An unexpected display error occurred. Please refresh the page to continue.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn-primary mt-6"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
