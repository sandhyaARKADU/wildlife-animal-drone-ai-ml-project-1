import React from 'react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  // Bypass authentication for testing purposes
  return <>{children}</>;
};

export default ProtectedRoute;
