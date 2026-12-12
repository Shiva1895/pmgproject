import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { notificationsApi } from '@/services/endpoints';
import { tokenStorage } from '@/services/api';
import type { RoleName } from '@/types';
import { cn, formatDateTime, getInitials, humanizeEnum } from '@/utils/cn';
import { GlobalSearchModal } from '@/components/GlobalSearchModal';

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  roles?: RoleName[];
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  {
    to: '/tasks',
    label: 'My Tasks',
    icon: CheckSquare,
    roles: ['CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER', 'TEAM_MEMBER'],
  },
  {
    to: '/client-requests',
    label: 'Client Requests',
    icon: Briefcase,
    roles: ['CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'CLIENT'],
  },
  {
    to: '/approvals',
    label: 'Approval Center',
    icon: CheckCircle2,
    roles: ['CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER'],
  },
  {
    to: '/teams',
    label: 'Teams & Depts',
    icon: Users,
    roles: ['CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER'],
  },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/collaboration', label: 'Collaboration', icon: MessageSquare },
  {
    to: '/analytics',
    label: 'Analytics',
    icon: BarChart3,
    roles: ['CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER', 'TEAM_MEMBER'],
  },
  {
    to: '/reports',
    label: 'Reports',
    icon: FileBarChart2,
    roles: ['CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER', 'CLIENT'],
  },
  {
    to: '/ai-assistant',
    label: 'AI Assistant',
    icon: Sparkles,
    badge: 'AI',
    roles: ['CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER', 'TEAM_MEMBER'],
  },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/users', label: 'Employees & Roles', icon: ShieldCheck, roles: ['CEO'] },
  { to: '/activity-logs', label: 'Activity Logs', icon: Activity, roles: ['CEO', 'PROJECT_MANAGER'] },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppLayout: React.FC = () => {
  const { user, primaryRole, hasRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const { data: unreadData } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.unreadCount,
    refetchInterval: 30000,
    enabled: Boolean(user),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications-list'],
    queryFn: notificationsApi.list,
    enabled: notifOpen && Boolean(user),
  });

  // Real-time WebSocket STOMP subscription
  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!user || !token) return;

    const wsUrl = import.meta.env.VITE_WS_URL || '/ws';
    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 10000,
      onConnect: () => {
        client.subscribe(`/topic/notifications/${user.id}`, (msg) => {
          try {
            const payload = JSON.parse(msg.body) as { title?: string; message?: string };
            showToast(payload.title || 'New notification', 'info', payload.message);
            queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
            queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
          } catch {
            // ignore malformed frame
          }
        });
      },
    });
    client.activate();
    return () => {
      client.deactivate();
    };
  }, [user, queryClient, showToast]);

  // Global search keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const visibleNav = NAV_ITEMS.filter((item) => !item.roles || hasRole(...item.roles));
  const unreadCount = unreadData?.count ?? 0;

  const handleMarkAllRead = async () => {
    await notificationsApi.markAllRead();
    queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#172554] text-slate-100">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <Layers className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="truncate">
              <p className="text-sm font-bold tracking-tight text-white">SmartTask</p>
              <p className="text-[10px] font-medium text-blue-200/80 uppercase tracking-wider">
                {humanizeEnum(primaryRole || '')}
              </p>
            </div>
          )}
        </Link>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-blue-200 hover:bg-white/10 hover:text-white"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-md p-1 text-blue-200 hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to || (item.to !== '/dashboard' && pathname.startsWith(item.to));
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
              {!collapsed && item.badge && (
                <span className="rounded bg-[#7C3AED] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
              {!collapsed && item.to === '/notifications' && unreadCount > 0 && (
                <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          to="/profile"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-white/10 transition-colors"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-bold text-white">
            {getInitials(user?.fullName)}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
              <p className="truncate text-[11px] text-blue-200/75">{user?.designation || user?.email}</p>
            </div>
          )}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Desktop Sidebar */}
      <aside className={cn('hidden lg:block shrink-0 transition-all duration-200', collapsed ? 'w-[72px]' : 'w-64')}>
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-xs h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-full max-w-md items-center justify-between rounded-lg border border-slate-200 bg-slate-50/80 px-3 text-xs text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                Search projects, tasks, teams, employees...
              </span>
              <kbd className="hidden sm:inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {hasRole('CEO', 'PROJECT_MANAGER', 'TECHNICAL_ARCHITECT', 'TEAM_LEADER') && (
              <button
                onClick={() => navigate(hasRole('CEO') ? '/projects/new' : '/tasks')}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" /> Quick Create
              </button>
            )}

            {!hasRole('CLIENT') && (
              <button
                onClick={() => navigate('/ai-assistant')}
                className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED]/10 px-2.5 py-1.5 text-xs font-semibold text-[#7C3AED] hover:bg-[#7C3AED]/20 dark:bg-violet-950/60 dark:text-violet-300"
                title="AI Smart Assistant"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden md:inline">AI</span>
              </button>
            )}

            <button
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl z-50 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button
                      onClick={handleMarkAllRead}
                      className="text-xs font-medium text-[#2563EB] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">You are all caught up.</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          onClick={async () => {
                            if (!n.read) {
                              await notificationsApi.markRead(n.id);
                              queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
                              queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
                            }
                            setNotifOpen(false);
                            navigate('/notifications');
                          }}
                          className={cn(
                            'cursor-pointer px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50',
                            !n.read && 'bg-blue-50/50 dark:bg-blue-950/20'
                          )}
                        >
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{n.title}</p>
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block border-t border-slate-200 py-2.5 text-center text-xs font-medium text-[#2563EB] hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#172554] text-xs font-semibold text-white">
                  {getInitials(user?.fullName)}
                </div>
                <span className="hidden md:inline text-xs font-medium text-slate-700 dark:text-slate-200">
                  {user?.firstName}
                </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl z-50 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                    <p className="text-xs font-semibold truncate">{user?.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <User className="h-3.5 w-3.5" /> My Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-3.5 w-3.5" /> Account Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
