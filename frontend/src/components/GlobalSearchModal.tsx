import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, FolderKanban, CheckSquare, Users, Flag, X } from 'lucide-react';
import { searchApi } from '@/services/endpoints';

export const GlobalSearchModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Record<string, Array<Record<string, unknown>>>>({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults({});
      return;
    }
    if (query.trim().length < 2) {
      setResults({});
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchApi.global(query.trim());
        setResults(data as Record<string, Array<Record<string, unknown>>>);
      } catch {
        setResults({});
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const projects = results.projects || [];
  const tasks = results.tasks || [];
  const employees = results.employees || [];
  const milestones = results.milestones || [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 pt-20 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, tasks, employees, teams, milestones..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {loading && <p className="py-6 text-center text-xs text-slate-500">Searching...</p>}
          {!loading && query.trim().length < 2 && (
            <p className="py-8 text-center text-xs text-slate-500">
              Type at least 2 characters to search across your authorized workspace.
            </p>
          )}
          {!loading &&
            query.trim().length >= 2 &&
            projects.length === 0 &&
            tasks.length === 0 &&
            employees.length === 0 &&
            milestones.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">No matching results found.</p>
            )}

          {projects.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase text-slate-400">Projects</p>
              {projects.map((p) => (
                <button
                  key={String(p.id)}
                  onClick={() => {
                    onClose();
                    navigate(`/projects/${p.id}`);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FolderKanban className="h-4 w-4 text-[#2563EB]" />
                  <span className="font-mono text-xs text-slate-500">{String(p.projectKey || '')}</span>
                  <span className="font-medium truncate">{String(p.name || '')}</span>
                </button>
              ))}
            </div>
          )}

          {tasks.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase text-slate-400">Tasks</p>
              {tasks.map((t) => (
                <button
                  key={String(t.id)}
                  onClick={() => {
                    onClose();
                    navigate(`/tasks/${t.id}`);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <CheckSquare className="h-4 w-4 text-[#7C3AED]" />
                  <span className="font-mono text-xs text-slate-500">{String(t.taskKey || '')}</span>
                  <span className="font-medium truncate">{String(t.title || '')}</span>
                </button>
              ))}
            </div>
          )}

          {employees.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase text-slate-400">People</p>
              {employees.map((u) => (
                <button
                  key={String(u.id)}
                  onClick={() => {
                    onClose();
                    navigate('/teams');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Users className="h-4 w-4 text-emerald-600" />
                  <span className="font-medium">{String(u.fullName || '')}</span>
                  <span className="text-xs text-slate-500 truncate">{String(u.designation || u.email || '')}</span>
                </button>
              ))}
            </div>
          )}

          {milestones.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase text-slate-400">Milestones</p>
              {milestones.map((m) => (
                <button
                  key={String(m.id)}
                  onClick={() => {
                    onClose();
                    navigate(`/projects/${m.projectId}`);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Flag className="h-4 w-4 text-amber-500" />
                  <span className="font-medium truncate">{String(m.title || '')}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
