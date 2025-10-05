// Authentication utility functions

export const isAuthenticated = (): boolean => {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  
  if (!token || !user) {
    return false;
  }
  
  try {
    // Basic validation - check if user data is valid JSON
    JSON.parse(user);
    return true;
  } catch {
    // Invalid user data, clear it
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return false;
  }
};

export const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('No authentication token found');
  }
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
};

export const logout = (): void => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login';
};

export const checkTokenExpiry = (): boolean => {
  const token = localStorage.getItem('token');
  if (!token) {
    return false;
  }
  
  try {
    // Decode the JWT token to check expiry
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiryTime = payload.exp * 1000; // Convert to milliseconds
    const currentTime = Date.now();
    
    if (currentTime >= expiryTime) {
      // Token has expired
      logout();
      return false;
    }
    
    return true;
  } catch {
    // Invalid token format
    logout();
    return false;
  }
}; 
