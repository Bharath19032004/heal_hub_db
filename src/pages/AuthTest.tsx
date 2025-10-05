import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { isAuthenticated, getAuthHeaders, logout } from '@/utils/auth';

const AuthTest = () => {
  const [authStatus, setAuthStatus] = useState<string>('Checking...');
  const [userData, setUserData] = useState<any>(null);
  const [apiTestResult, setApiTestResult] = useState<string>('');
  const { toast } = useToast();

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = () => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (!token || !user) {
      setAuthStatus('Not authenticated');
      setUserData(null);
      return;
    }

    try {
      const parsedUser = JSON.parse(user);
      setUserData(parsedUser);
      setAuthStatus('Authenticated');
    } catch (error) {
      setAuthStatus('Invalid user data');
      setUserData(null);
    }
  };

  const testApiCall = async () => {
    try {
      const headers = getAuthHeaders();
      const response = await fetch('http://localhost:7860/api/patients', {
        headers
      });

      if (response.ok) {
        const data = await response.json();
        setApiTestResult(`API call successful! Found ${data.patients?.length || 0} patients`);
        toast({
          title: "Success",
          description: "API call successful",
        });
      } else {
        const errorData = await response.json();
        setApiTestResult(`API call failed: ${response.status} - ${errorData.error}`);
        toast({
          title: "Error",
          description: `API call failed: ${errorData.error}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      setApiTestResult(`Network error: ${error}`);
      toast({
        title: "Error",
        description: "Network error occurred",
        variant: "destructive",
      });
    }
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-8">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Test</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Authentication Status:</h3>
              <p className={`p-2 rounded ${authStatus === 'Authenticated' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {authStatus}
              </p>
            </div>

            {userData && (
              <div>
                <h3 className="font-semibold mb-2">User Data:</h3>
                <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                  {JSON.stringify(userData, null, 2)}
                </pre>
              </div>
            )}

            <div>
              <h3 className="font-semibold mb-2">API Test:</h3>
              <Button onClick={testApiCall} className="mb-4">
                Test API Call
              </Button>
              {apiTestResult && (
                <p className={`p-2 rounded text-sm ${apiTestResult.includes('successful') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {apiTestResult}
                </p>
              )}
            </div>

            <div className="flex gap-4">
              <Button onClick={handleLogout} variant="destructive">
                Logout
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthTest; 
