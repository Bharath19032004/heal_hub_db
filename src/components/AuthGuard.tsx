import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAuthenticated as checkAuth, checkTokenExpiry } from '@/utils/auth';

interface AuthGuardProps {
  children: React.ReactNode;
}

const AuthGuard = ({ children }: AuthGuardProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const validateAuth = () => {
      // Check if user is authenticated
      if (!checkAuth()) {
        console.log('User not authenticated, redirecting to login');
        navigate('/login');
        return;
      }

      // Check if token has expired
      if (!checkTokenExpiry()) {
        console.log('Token expired, redirecting to login');
        navigate('/login');
        return;
      }

      setIsAuthenticated(true);
      setIsLoading(false);
    };

    validateAuth();
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : null;
};

export default AuthGuard; 
