import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Error captured by boundary; avoid exposing stack traces to users
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false });
    window.location.assign("/");
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center bg-neutral-50 px-4 py-16">
          <div className="max-w-md w-full bg-white rounded-3xl border border-neutral-200 shadow-lg p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-neutral-950">
                Something went wrong
              </h1>
              <p className="text-sm text-neutral-600 leading-relaxed">
                We encountered an unexpected display error. Refresh the page or
                return home to continue exploring StayLux.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Button
                type="button"
                onClick={this.handleReload}
                className="bg-neutral-950 hover:bg-neutral-800 text-white gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Reload Page
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={this.handleGoHome}
                className="gap-2"
              >
                <Home className="h-4 w-4" />
                Go Home
              </Button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
