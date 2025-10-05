import { toast } from '@/hooks/use-toast';

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
}

export const handleApiError = (error: any, customMessage?: string): void => {
  console.error('API Error:', error);

  let message = customMessage || 'An unexpected error occurred';

  if (error instanceof TypeError && error.message.includes('fetch')) {
    message = 'Network error. Please check your connection and try again.';
  } else if (error.status === 401) {
    message = 'Authentication failed. Please log in again.';
    // Redirect to login
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  } else if (error.status === 403) {
    message = 'You do not have permission to perform this action.';
  } else if (error.status === 404) {
    message = 'The requested resource was not found.';
  } else if (error.status === 500) {
    message = 'Server error. Please try again later.';
  } else if (error.message) {
    message = error.message;
  }

  toast({
    title: "Error",
    description: message,
    variant: "destructive",
  });
};

export const handleNetworkError = (error: any): void => {
  console.error('Network Error:', error);
  
  toast({
    title: "Network Error",
    description: "Please check your internet connection and try again.",
    variant: "destructive",
  });
};

export const handleValidationError = (errors: Record<string, string[]>): void => {
  const errorMessages = Object.values(errors).flat();
  
  toast({
    title: "Validation Error",
    description: errorMessages.join(', '),
    variant: "destructive",
  });
};

export const isNetworkError = (error: any): boolean => {
  return (
    error instanceof TypeError ||
    error.message?.includes('fetch') ||
    error.message?.includes('network') ||
    !navigator.onLine
  );
};

export const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> => {
  let lastError: any;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (i === maxRetries - 1) {
        throw error;
      }

      // Only retry on network errors
      if (!isNetworkError(error)) {
        throw error;
      }

      // Wait before retrying with exponential backoff
      const delay = baseDelay * Math.pow(2, i);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}; 
