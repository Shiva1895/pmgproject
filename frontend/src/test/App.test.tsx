import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { LoadingPreloader, LoadingSkeleton } from '@/components/ui/StateViews';
import { LoginPage } from '@/pages/auth/LoginPage';
import { LandingPage } from '@/pages/public/LandingPage';

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>{ui}</MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('SmartTask Frontend Core Tests', () => {
  it('announces page loading accessibly', () => {
    render(<LoadingPreloader />);
    expect(screen.getByRole('status')).toHaveTextContent(/Loading your workspace/i);
  });

  it('announces data loading accessibly', () => {
    render(<LoadingSkeleton />);
    expect(screen.getByRole('status', { name: /Loading data/i })).toBeInTheDocument();
  });

  it('renders LandingPage enterprise hero and navigation CTAs', () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getByText(/Align Teams, Ship Faster, Govern Every Milestone/i)).toBeInTheDocument();
    expect(screen.getByText(/6-Role Enterprise RBAC/i)).toBeInTheDocument();
  });

  it('validates LoginPage form inputs on empty submit', async () => {
    renderWithProviders(<LoginPage />);
    const submitBtn = screen.getByRole('button', { name: /Sign In to Workspace/i });
    fireEvent.click(submitBtn);
    expect(await screen.findByText(/Enter your email or username/i)).toBeInTheDocument();
    expect(await screen.findByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
  });
});
