import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { getAuthHeaders } from '@/utils/auth';

const PhotoDebug = () => {
  const [photoInfo, setPhotoInfo] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const { toast } = useToast();

  const fetchPhotoInfo = async () => {
    setIsLoading(true);
    try {
      const headers = getAuthHeaders();
      const response = await fetch('http://localhost:7860/api/debug-photos', {
        headers
      });

      if (response.ok) {
        const data = await response.json();
        setPhotoInfo(data.photo_info || []);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch photo information",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error fetching photo info:', error);
      toast({
        title: "Error",
        description: "Network error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fixPhotoUrls = async () => {
    setIsFixing(true);
    try {
      const headers = getAuthHeaders();
      const response = await fetch('http://localhost:7860/api/fix-photo-urls', {
        method: 'POST',
        headers
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Success",
          description: data.message,
        });
        // Refresh the photo info
        await fetchPhotoInfo();
      } else {
        toast({
          title: "Error",
          description: "Failed to fix photo URLs",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error fixing photo URLs:', error);
      toast({
        title: "Error",
        description: "Network error occurred",
        variant: "destructive",
      });
    } finally {
      setIsFixing(false);
    }
  };

  useEffect(() => {
    fetchPhotoInfo();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Photo Debug Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex gap-4">
              <Button onClick={fixPhotoUrls} disabled={isFixing} variant="outline">
                {isFixing ? 'Fixing...' : 'Fix Photo URLs'}
              </Button>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Patient Photo Information:</h3>
              {photoInfo.length === 0 ? (
                <p className="text-gray-500">No patients found</p>
              ) : (
                <div className="space-y-4">
                  {photoInfo.map((info, index) => (
                    <div key={index} className="border rounded-lg p-4 bg-gray-50">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <strong>Patient:</strong>
                          <p className="text-sm">{info.patient_name}</p>
                        </div>
                        <div>
                          <strong>Photo URL:</strong>
                          <p className="text-sm font-mono text-xs break-all">{info.photo_url}</p>
                        </div>
                        <div>
                          <strong>File Exists:</strong>
                          <p className={`text-sm ${info.photo_exists ? 'text-green-600' : 'text-red-600'}`}>
                            {info.photo_exists ? '✅ Yes' : '❌ No'}
                          </p>
                        </div>
                        <div>
                          <strong>Status:</strong>
                          <p className={`text-sm ${info.photo_exists ? 'text-green-600' : 'text-red-600'}`}>
                            {info.photo_exists ? 'Working' : 'Broken'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-800 mb-2">Instructions:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Click "Fix Photo URLs" to correct any URLs with full paths</li>
                <li>• Green checkmarks indicate photos that should load correctly</li>
                <li>• Red X marks indicate missing or broken photo files</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PhotoDebug; 
