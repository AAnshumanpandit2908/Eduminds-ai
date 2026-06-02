import React from 'react';
import { NotFoundPage } from './ui/404-page-not-found';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <NotFoundPage 
          title="Application Error"
          message="Something went wrong. Please try reloading the page." 
        />
      );
    }

    return this.props.children;
  }
}
