import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { usersApi } from '@/services/endpoints';
import { extractErrorMessage } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { getInitials, humanizeEnum } from '@/utils/cn';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [designation, setDesignation] = useState(user?.designation || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await usersApi.updateMe({
        firstName,
        lastName,
        designation,
        phone,
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await refreshUser();
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await usersApi.uploadAvatar(file);
      await refreshUser();
      showToast('Profile photo updated', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardContent className="pt-6 flex flex-wrap items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#172554] text-xl font-bold text-white">
            {getInitials(user?.fullName)}
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{user?.fullName}</h1>
            <p className="text-xs text-slate-500">{user?.email} · {user?.departmentName || 'Organization'}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(user?.roles || []).map((r) => <Badge key={r} tone="blue">{humanizeEnum(r)}</Badge>)}
            </div>
          </div>
          <label className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            Upload Photo
            <input type="file" accept="image/*" onChange={handleAvatar} className="hidden" />
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Profile Information</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              <Input label="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Designation" value={designation} onChange={(e) => setDesignation(e.target.value)} />
              <Input label="Contact Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <Input
              label="Skills (comma-separated)"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, TypeScript, Spring Boot, PostgreSQL"
            />
            <Button type="submit" isLoading={saving}>Save Profile</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
