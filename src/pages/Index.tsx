
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Dashboard from './Dashboard';

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is authenticated
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (!token || !user) {
      // Redirect to login if not authenticated
      navigate('/login');
      return;
    }

    // If authenticated, redirect to dashboard
    navigate('/dashboard');
  }, [navigate]);

  // This component won't render anything as it will redirect
  return null;
};

export default Index;
