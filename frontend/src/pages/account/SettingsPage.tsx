import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { formatDateTime } from '@/utils/cn';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const sessionsQ = useQuery({ queryKey: ['my-sessions'], queryFn: authApi.getSessions });
  const historyQ = useQuery({ queryKey: ['login-history'], queryFn: authApi.getLoginHistory });

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      showToast('Password updated successfully', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#172554] dark:text-white">Account & Security Settings</h1>
        <p className="text-xs text-slate-500">Theme preference, password rotation, active sessions, and login history</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
          <CardContent className="flex gap-3">
            <Button variant={theme === 'light' ? 'primary' : 'outline'} size="sm" onClick={() => setTheme('light')}>
              Light Mode
            </Button>
            <Button variant={theme === 'dark' ? 'primary' : 'outline'} size="sm" onClick={() => setTheme('dark')}>
              Dark Mode
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Change Password</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <Input label="Current Password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              <Input label="New Password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <Button type="submit" size="sm" isLoading={saving}>Update Password</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Active Sessions</CardTitle></CardHeader>
        <CardContent className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {(sessionsQ.data || []).map((s) => (
            <div key={String(s.id)} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-medium">{String(s.deviceInfo || 'Browser Session')}</p>
                <p className="text-slate-500">{String(s.ipAddress || '')} · Active {formatDateTime(String(s.lastActiveAt || ''))}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await authApi.revokeSession(Number(s.id));
                  qc.invalidateQueries({ queryKey: ['my-sessions'] });
                }}
              >
                Revoke
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Recent Login History</CardTitle></CardHeader>
        <CardContent className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {(historyQ.data || []).slice(0, 8).map((h) => (
            <div key={String(h.id)} className="flex items-center justify-between py-2.5">
              <span>{h.success ? 'Successful login' : `Failed (${String(h.failureReason || 'Invalid')})`} · {String(h.ipAddress || '')}</span>
              <span className="text-slate-400">{formatDateTime(String(h.createdAt || ''))}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
