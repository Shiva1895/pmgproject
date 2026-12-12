import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { CeoDashboard } from './CeoDashboard';
import { PmDashboard } from './PmDashboard';
import { TaDashboard } from './TaDashboard';
import { TeamLeaderDashboard } from './TeamLeaderDashboard';
import { EmployeeDashboard } from './EmployeeDashboard';
import { ClientDashboard } from './ClientDashboard';

export const RoleDashboardRouter: React.FC = () => {
  const { primaryRole } = useAuth();

  switch (primaryRole) {
    case 'CEO':
      return <CeoDashboard />;
    case 'PROJECT_MANAGER':
      return <PmDashboard />;
    case 'TECHNICAL_ARCHITECT':
      return <TaDashboard />;
    case 'TEAM_LEADER':
      return <TeamLeaderDashboard />;
    case 'CLIENT':
      return <ClientDashboard />;
    default:
      return <EmployeeDashboard />;
  }
};
