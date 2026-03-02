import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import authService from '../services/authService';
import type { AuthUser } from '../services/authService';
import FullPageLoader from './FullPageLoader';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    authService.getMe().then((u) => {
      if (!cancelled) setUser(u);
    }).catch(() => {
      if (!cancelled) setUser(null);
    });
    return () => { cancelled = true; };
  }, []);

  if (user === undefined) {
    return <FullPageLoader />;
  }

  if (user === null) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
