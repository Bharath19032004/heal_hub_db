import { useState, useEffect } from 'react';
import { X, Play, Pause, Volume2, AlertTriangle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface DebugAudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AudioFile {
  id: string;
  patientName: string;
  fileName: string;
  path: string;
  status: 'valid' | 'invalid' | 'missing';
  size?: number;
  lastModified?: string;
}

const DebugAudioModal = ({ isOpen, onClose }: DebugAudioModalProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [audioFiles, setAudioFiles] = useState<AudioFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<AudioFile | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchAudioFiles();
    }
  }, [isOpen]);

  const fetchAudioFiles = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:7860/api/debug-audio', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAudioFiles(data.audioFiles || []);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch audio files",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Fetch audio files error:', error);
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAudio = (file: AudioFile) => {
    if (selectedFile?.id === file.id && audioElement) {
      if (isPlaying) {
        audioElement.pause();
        setIsPlaying(false);
      } else {
        audioElement.play();
        setIsPlaying(true);
      }
    } else {
      // Stop current audio if playing
      if (audioElement) {
        audioElement.pause();
        setIsPlaying(false);
      }

      // Create new audio element
      const audio = new Audio(file.path);
      audio.addEventListener('ended', () => setIsPlaying(false));
      audio.addEventListener('error', () => {
        toast({
          title: "Error",
          description: "Failed to play audio file",
          variant: "destructive",
        });
        setIsPlaying(false);
      });

      setAudioElement(audio);
      setSelectedFile(file);
      audio.play();
      setIsPlaying(true);
    }
  };

  const handleRepairAudio = async (fileId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:7860/api/repair-audio/${fileId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Audio file repaired successfully",
        });
        fetchAudioFiles(); // Refresh the list
      } else {
        const data = await response.json();
        toast({
          title: "Error",
          description: data.error || "Failed to repair audio file",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Repair audio error:', error);
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'invalid':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'missing':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'valid':
        return 'Valid';
      case 'invalid':
        return 'Invalid';
      case 'missing':
        return 'Missing';
      default:
        return 'Unknown';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid':
        return 'text-green-600 bg-green-50';
      case 'invalid':
        return 'text-yellow-600 bg-yellow-50';
      case 'missing':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Debug Audio Files</h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading audio files...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {audioFiles.length === 0 ? (
                <div className="text-center py-8">
                  <Volume2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No audio files found</p>
                </div>
              ) : (
                audioFiles.map((file) => (
                  <div
                    key={file.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-medium text-gray-900">{file.patientName}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(file.status)}`}>
                            {getStatusIcon(file.status)}
                            <span className="ml-1">{getStatusText(file.status)}</span>
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{file.fileName}</p>
                        <p className="text-xs text-gray-500">{file.path}</p>
                        {file.size && (
                          <p className="text-xs text-gray-500">
                            Size: {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePlayAudio(file)}
                          disabled={file.status === 'missing'}
                        >
                          {selectedFile?.id === file.id && isPlaying ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                        {file.status !== 'valid' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRepairAudio(file.id)}
                          >
                            Repair
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DebugAudioModal; 
