import { type ReactNode } from 'react';
import { useAuth } from '@/stores/auth';

interface CanProps {
  permission?: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export function Can({ children }: CanProps) {
  const { user } = useAuth();
  if (!user) return null;
  return <>{children}</>;
}

interface ProtectedRouteProps {
  permission?: string;
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  return <>{children}</>;
}
