import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Layers, Moon, Sun, ArrowRight } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export const PublicLayout: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();

  const navLinks = [
    { to: '/', label: 'Platform' },
    { to: '/features', label: 'Features' },
    { to: '/about', label: 'About' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1120]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#172554] text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#172554] dark:text-white">
                SmartTask
              </span>
              <span className="ml-1.5 hidden rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#7C3AED] sm:inline-block dark:bg-violet-950 dark:text-violet-300">
                ENTERPRISE
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  'text-sm font-medium transition-colors',
                  pathname === link.to
                    ? 'text-[#2563EB] dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">
                  Go to Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-[#111827]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Smart Task & Project Management System. Enterprise SaaS Platform.</p>
          <div className="flex items-center gap-5">
            <Link to="/features" className="hover:text-slate-900 dark:hover:text-white">
              Features
            </Link>
            <Link to="/about" className="hover:text-slate-900 dark:hover:text-white">
              Architecture
            </Link>
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
              Portal Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
