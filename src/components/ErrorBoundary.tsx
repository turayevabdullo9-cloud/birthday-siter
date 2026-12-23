import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Kutilmagan xatolik yuz berdi.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDF9F8] text-[#3A2229] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E8D5DA] rounded-2xl p-8 text-center shadow-sm">
            <h1 className="font-display text-3xl font-semibold text-[#3A2229] mb-3">
              Sahifani yangilab ko‘ring
            </h1>
            <p className="text-sm text-[#6E4F59] mb-6 leading-relaxed">
              Texnik nosozlik yuz berdi. Iltimos, sahifani qayta yuklang.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#9D4463] text-white text-sm font-medium hover:bg-[#853652] transition-colors"
            >
              Qayta yuklash
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
