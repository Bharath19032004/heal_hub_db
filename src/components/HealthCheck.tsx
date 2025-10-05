import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_BASE_URL } from '@/config';

interface HealthStatus {
  backend: 'healthy' | 'unhealthy' | 'checking';
  database: 'healthy' | 'unhealthy' | 'checking';
  lastCheck: Date | null;
}

const HealthCheck = () => {
  const [healthStatus, setHealthStatus] = useState<HealthStatus>({
    backend: 'checking',
    database: 'checking',
    lastCheck: null
  });
  const [showDetails, setShowDetails] = useState(false);
  const { toast } = useToast();

  const checkHealth = async () => {
    setHealthStatus(prev => ({
      ...prev,
      backend: 'checking',
      database: 'checking'
    }));

    try {
      // Check backend health
      const response = await fetch(`${API_BASE_URL}/`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setHealthStatus(prev => ({
          ...prev,
          backend: 'healthy',
          database: 'healthy', // Assuming if backend is up, DB is also up
          lastCheck: new Date()
        }));
      } else {
        setHealthStatus(prev => ({
          ...prev,
          backend: 'unhealthy',
          database: 'unhealthy',
          lastCheck: new Date()
        }));
      }
    } catch (error) {
      console.error('Health check failed:', error);
      setHealthStatus(prev => ({
        ...prev,
        backend: 'unhealthy',
        database: 'unhealthy',
        lastCheck: new Date()
      }));

      toast({
        title: "Backend Unavailable",
        description: "Cannot connect to the server. Please check your connection.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    checkHealth();
    
    // Check health every 30 seconds
    const interval = setInterval(checkHealth, 30000);
    
    return () => clearInterval(interval);
  }, [toast]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'unhealthy':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'checking':
        return <AlertTriangle className="h-4 w-4 text-yellow-500 animate-pulse" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'Healthy';
      case 'unhealthy':
        return 'Unhealthy';
      case 'checking':
        return 'Checking...';
      default:
        return 'Unknown';
    }
  };

  const isAllHealthy = healthStatus.backend === 'healthy' && healthStatus.database === 'healthy';

  if (isAllHealthy && !showDetails) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-white rounded-lg shadow-lg border p-4 max-w-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-gray-900">System Health</h3>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs text-gray-500 hover:text-gray-700"
          >
            {showDetails ? 'Hide' : 'Show'} Details
          </button>
        </div>

        {showDetails && (
          <div className="space-y-2 mb-3">
            <div className="flex items-center justify-between text-sm">
              <span>Backend API</span>
              <div className="flex items-center gap-2">
                {getStatusIcon(healthStatus.backend)}
                <span className={healthStatus.backend === 'healthy' ? 'text-green-600' : 'text-red-600'}>
                  {getStatusText(healthStatus.backend)}
                </span>
              </div>
            </div>
            
            <div className="flex items-center justify-between text-sm">
              <span>Database</span>
              <div className="flex items-center gap-2">
                {getStatusIcon(healthStatus.database)}
                <span className={healthStatus.database === 'healthy' ? 'text-green-600' : 'text-red-600'}>
                  {getStatusText(healthStatus.database)}
                </span>
              </div>
            </div>

            {healthStatus.lastCheck && (
              <div className="text-xs text-gray-500 mt-2">
                Last checked: {healthStatus.lastCheck.toLocaleTimeString()}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={checkHealth}
            className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
          >
            Check Now
          </button>
          
          {!isAllHealthy && (
            <button
              onClick={() => window.location.reload()}
              className="text-xs bg-gray-500 text-white px-2 py-1 rounded hover:bg-gray-600"
            >
              Reload
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default HealthCheck; 
