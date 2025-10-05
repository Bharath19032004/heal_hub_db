import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { 
  Search, 
  Play,
  Pause,
  Volume2, 
  VolumeX, 
  Edit, 
  Trash2, 
  Printer, 
  CheckCircle,
  Calendar,
  User,
  FileAudio,
  MoreHorizontal,
  RotateCcw,
  Download
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generatePatientReportPDF } from '@/utils/generatePatientReportPDF';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface Assessment {
  _id?: string;
  score: number;
  rating: string;
  timestamp: string;
  audioUrl?: string;
  patientName: string;
  patientPhoto?: string;
  caseNumber: string;
  patientId: string;
  comments?: string;
  // Patient details for reports
  patientAge?: number;
  patientGender?: string;
  patientPhone?: string;
  patientEmail?: string;
  patientAddress?: string;
}

interface PatientData {
  assessments?: Array<{
    _id?: string;
    score?: number;
    rating?: string;
    timestamp?: string;
    audioPath?: string;
    comments?: string;
    [key: string]: unknown;
  }>;
  fullName: string;
  photoUrl?: string;
  caseNumber: string;
  _id: string;
  age?: number;
  gender?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
}

export default function AssessmentReports() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [scoreFilter, setScoreFilter] = useState('all');
  const [filteredAssessments, setFilteredAssessments] = useState<Assessment[]>([]);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState<{ [key: string]: number }>({});
  const [audioDuration, setAudioDuration] = useState<{ [key: string]: number }>({});
  const [audioVolume, setAudioVolume] = useState<{ [key: string]: number }>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [assessmentToDelete, setAssessmentToDelete] = useState<Assessment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  {/* Clean duplicates state removed as requested */}
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});

  // Calculate pagination
  const totalPages = Math.ceil(filteredAssessments.length / itemsPerPage);
  const paginatedAssessments = filteredAssessments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const fetchAssessments = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:7860/api/patients', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const patients = data.patients || [];
        const allAssessments: Assessment[] = [];
        patients.forEach((patient: PatientData) => {
          (patient.assessments || []).forEach((assessment) => {
            console.log('Assessment audioPath:', assessment.audioPath);
            const audioUrl = assessment.audioPath ? `http://localhost:7860/api/patient-audio/${assessment.audioPath.split('/').pop()}` : undefined;
            console.log('Constructed audioUrl:', audioUrl);
            allAssessments.push({
              _id: assessment._id,
              score: assessment.score || 0,
              rating: assessment.rating || 'N/A',
              timestamp: assessment.timestamp || new Date().toISOString(),
              patientName: patient.fullName,
              patientPhoto: patient.photoUrl,
              caseNumber: patient.caseNumber,
              patientId: patient._id,
              audioUrl: audioUrl,
              comments: assessment.comments || '',
              // Include patient details
              patientAge: patient.age,
              patientGender: patient.gender,
              patientPhone: patient.phoneNumber,
              patientEmail: patient.email,
              patientAddress: patient.address
            });
          });
        });
        // Remove duplicates based on assessment ID, timestamp, and content similarity
        const uniqueAssessments = allAssessments.filter((assessment, index, self) => 
          index === self.findIndex(a => {
            // If they have the same ID, they're duplicates
            if (a._id === assessment._id) return true;
            
            // If they have the same patient, score, rating, and timestamp (within 5 seconds), they're duplicates
            if (a.patientId === assessment.patientId && 
                a.score === assessment.score && 
                a.rating === assessment.rating) {
              const timeDiff = Math.abs(new Date(a.timestamp).getTime() - new Date(assessment.timestamp).getTime());
              return timeDiff > 5000; // 5 seconds
            }
            
            return true;
          })
        );
        
        // Sort by timestamp descending
        uniqueAssessments.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setAssessments(uniqueAssessments);
        setFilteredAssessments(uniqueAssessments);
      } else {
        console.error('Failed to fetch assessments:', response.status);
        toast({
          title: "Error",
          description: "Failed to load assessments.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error fetching assessments:', error);
      toast({
        title: "Error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAssessments();
    
    // Listen for storage events (when assessments are saved)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'assessmentUpdated' || e.key === 'assessmentSaved') {
        fetchAssessments();
        // Remove the flag
        localStorage.removeItem('assessmentUpdated');
        localStorage.removeItem('assessmentSaved');
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom events
    const handleAssessmentUpdate = () => {
      fetchAssessments();
    };
    
    window.addEventListener('assessmentSaved', handleAssessmentUpdate);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('assessmentSaved', handleAssessmentUpdate);
    };
  }, [toast, fetchAssessments]);

  useEffect(() => {
    let filtered = assessments;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(assessment => 
        assessment.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assessment.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          break;
      }
      
      filtered = filtered.filter(assessment => 
        new Date(assessment.timestamp) >= filterDate
      );
    }

    // Score filter
    if (scoreFilter !== 'all') {
      filtered = filtered.filter(assessment => {
        const rating = assessment.rating?.toLowerCase();
        return rating === scoreFilter;
      });
    }

    setFilteredAssessments(filtered);
  }, [searchTerm, dateFilter, scoreFilter, assessments]);

  const getRatingColor = (rating: string) => {
    switch (rating?.toLowerCase()) {
      case 'normal':
        return 'bg-green-100 text-green-700';
      case 'mild':
        return 'bg-yellow-100 text-yellow-700';
      case 'moderate':
        return 'bg-orange-100 text-orange-700';
      case 'severe':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const playAudio = async (assessmentId: string, audioUrl?: string, replay: boolean = false) => {
    try {
      console.log('=== AUDIO PLAYBACK DEBUG ===');
      console.log('Assessment ID:', assessmentId);
      console.log('Audio URL:', audioUrl);
      console.log('Current playing audio:', playingAudio);
      console.log('Replay mode:', replay);
      
      if (playingAudio && playingAudio !== assessmentId) {
        const currentAudio = audioRefs.current[playingAudio];
        if (currentAudio) {
          console.log('Stopping current audio:', playingAudio);
          currentAudio.pause();
          currentAudio.currentTime = 0;
        }
      }

      if (!audioUrl) {
        console.log('No audio URL provided');
        toast({
          title: "No Audio",
          description: "No audio file available for this assessment.",
          variant: "destructive",
        });
        return;
      }

      // Check if audio file exists first
      try {
        console.log('Checking if audio file exists...');
        const response = await fetch(audioUrl, { method: 'HEAD' });
        console.log('Audio file check response:', response.status, response.statusText);
        if (!response.ok) {
          console.log('Audio file not found on server');
          toast({
            title: "Audio Not Found",
            description: "Audio file not found on server.",
            variant: "destructive",
          });
          return;
        }
      } catch (error) {
        console.log('Error checking audio file:', error);
        toast({
          title: "Audio Error",
          description: "Cannot access audio file.",
          variant: "destructive",
        });
        return;
      }

      let audio = audioRefs.current[assessmentId];
      
      // If no audio element exists or if it's a different URL, create a new one
      if (!audio || audio.src !== audioUrl) {
        console.log('Creating new audio element for:', assessmentId);
        
        // Clean up existing audio element if it exists
        if (audio) {
          audio.pause();
          audio.removeEventListener('loadedmetadata', () => {});
          audio.removeEventListener('timeupdate', () => {});
          audio.removeEventListener('ended', () => {});
          audio.removeEventListener('error', () => {});
          audio.removeEventListener('canplay', () => {});
          audio.removeEventListener('loadstart', () => {});
          audio.removeEventListener('loadeddata', () => {});
        }
        
        audio = new Audio();
        audio.crossOrigin = 'anonymous';
        audio.preload = 'metadata';
        audioRefs.current[assessmentId] = audio;
        
        // Set up event listeners
        const onLoadedMetadata = () => {
          console.log('Audio metadata loaded for:', assessmentId, 'Duration:', audio.duration);
          setAudioDuration(prev => ({ ...prev, [assessmentId]: audio.duration }));
        };

        const onTimeUpdate = () => {
          setAudioProgress(prev => ({ ...prev, [assessmentId]: audio.currentTime }));
        };

        const onEnded = () => {
          console.log('Audio ended for:', assessmentId);
          setPlayingAudio(null);
          setAudioProgress(prev => ({ ...prev, [assessmentId]: 0 }));
        };

        const onError = (e: Event) => {
          console.error('Audio error for:', assessmentId, e);
          toast({
            title: "Audio Error",
            description: "Failed to load audio file.",
            variant: "destructive",
          });
          setPlayingAudio(null);
        };

        const onCanPlay = () => {
          console.log('Audio can play for:', assessmentId);
        };

        const onLoadStart = () => {
          console.log('Audio load started for:', assessmentId);
        };

        const onLoadedData = () => {
          console.log('Audio data loaded for:', assessmentId);
        };

        audio.addEventListener('loadedmetadata', onLoadedMetadata);
        audio.addEventListener('timeupdate', onTimeUpdate);
        audio.addEventListener('ended', onEnded);
        audio.addEventListener('error', onError);
        audio.addEventListener('canplay', onCanPlay);
        audio.addEventListener('loadstart', onLoadStart);
        audio.addEventListener('loadeddata', onLoadedData);
        
        // Set the source after adding event listeners
        audio.src = audioUrl;
      }

      if (playingAudio === assessmentId) {
        console.log('Pausing audio for:', assessmentId);
        audio.pause();
        setPlayingAudio(null);
      } else {
        console.log('Starting audio playback for:', assessmentId);
        console.log('Audio element ready state:', audio.readyState);
        console.log('Audio element network state:', audio.networkState);
        
        // Ensure audio is loaded before playing
        if (audio.readyState < 2) { // HAVE_CURRENT_DATA
          console.log('Audio not ready, waiting for data...');
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('Audio loading timeout'));
            }, 10000); // 10 second timeout
            
            const onCanPlay = () => {
              clearTimeout(timeout);
              audio.removeEventListener('canplay', onCanPlay);
              audio.removeEventListener('error', onError);
              resolve(true);
            };
            
            const onError = (e: Event) => {
              clearTimeout(timeout);
              audio.removeEventListener('canplay', onCanPlay);
              audio.removeEventListener('error', onError);
              reject(e);
            };
            
            audio.addEventListener('canplay', onCanPlay);
            audio.addEventListener('error', onError);
          });
        }
        
        try {
          await audio.play();
          console.log('Audio playback started successfully for:', assessmentId);
          setPlayingAudio(assessmentId);
        } catch (playError) {
          console.error('Error starting audio playback:', playError);
          
          // Check if it's an autoplay policy error
          if (playError instanceof Error && playError.message.includes('autoplay')) {
            toast({
              title: "Audio Autoplay Blocked",
              description: "Please click the play button again to start audio playback.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Audio Error",
              description: "Failed to start audio playback. Please try again.",
              variant: "destructive",
            });
          }
        }
      }
    } catch (error) {
      console.error('Play audio error:', error);
      toast({
        title: "Audio Error",
        description: "Failed to play audio file.",
        variant: "destructive",
      });
    }
  };

  const toggleMute = (assessmentId: string) => {
    const audio = audioRefs.current[assessmentId];
    if (audio) {
      const newVolume = audio.volume > 0 ? 0 : 1;
      audio.volume = newVolume;
      setAudioVolume(prev => ({ ...prev, [assessmentId]: newVolume }));
    }
  };

  const replayAudio = (assessmentId: string, audioUrl?: string) => {
    const audio = audioRefs.current[assessmentId];
    if (audio) {
      audio.currentTime = 0;
      audio.play();
    } else {
      playAudio(assessmentId, audioUrl, true);
    }
  };

  const editAssessment = (assessment: Assessment) => {
    navigate(`/patient-profile/${assessment.patientId}`, {
      state: { editAssessment: assessment }
    });
  };

  const printAssessment = async (assessment: Assessment) => {
    try {
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;
      
      // Get patient data from the assessment with full details
      const patientData = {
        fullName: assessment.patientName,
        caseNumber: assessment.caseNumber,
        id: assessment.patientId,
        age: assessment.patientAge || 0,
        gender: assessment.patientGender || 'N/A',
        phoneNumber: assessment.patientPhone || 'N/A',
        doctorName: user?.fullName || 'Dr. Doctor',
        photoUrl: assessment.patientPhoto
      };

      const assessmentData = {
        score: assessment.score,
        rating: assessment.rating,
        timestamp: assessment.timestamp,
        comments: assessment.comments,
        audioPath: assessment.audioUrl?.split('/').pop() || ''
      };

      await generatePatientReportPDF({
        patient: patientData,
        assessment: assessmentData,
        doctorName: user?.fullName || 'Dr. Doctor'
      }, 'print');
      
      toast({
        title: "Success",
        description: "Assessment report sent to printer.",
      });
    } catch (error) {
      console.error('Print error:', error);
      toast({
        title: "Error",
        description: "Failed to print assessment report.",
        variant: "destructive",
      });
    }
  };

  const downloadAssessmentPDF = async (assessment: Assessment) => {
    try {
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;
      
      // Get patient data from the assessment with full details
      const patientData = {
        fullName: assessment.patientName,
        caseNumber: assessment.caseNumber,
        id: assessment.patientId,
        age: assessment.patientAge || 0,
        gender: assessment.patientGender || 'N/A',
        phoneNumber: assessment.patientPhone || 'N/A',
        doctorName: user?.fullName || 'Dr. Doctor',
        photoUrl: assessment.patientPhoto
      };

      const assessmentData = {
        score: assessment.score,
        rating: assessment.rating,
        timestamp: assessment.timestamp,
        comments: assessment.comments,
        audioPath: assessment.audioUrl?.split('/').pop() || ''
      };

      await generatePatientReportPDF({
        patient: patientData,
        assessment: assessmentData,
        doctorName: user?.fullName || 'Dr. Doctor'
      }, 'save');
      
      toast({
        title: "Success",
        description: "Assessment report downloaded successfully.",
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Error",
        description: "Failed to download assessment report.",
        variant: "destructive",
      });
    }
  };

  const deleteAssessment = async (assessment: Assessment) => {
    setIsDeleting(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:7860/api/patients/${assessment.patientId}/assessments/${assessment._id}`,
        {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (response.ok) {
        setAssessments(prev => prev.filter(a => a._id !== assessment._id));
        setFilteredAssessments(prev => prev.filter(a => a._id !== assessment._id));
        
        toast({
          title: "Success",
          description: "Assessment deleted successfully.",
        });
      } else {
        throw new Error('Failed to delete assessment');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete assessment.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setAssessmentToDelete(null);
    }
  };

  {/* Clean duplicates function removed as requested */}

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatProgress = (current: number, total: number) => {
    return `${formatTime(current || 0)} / ${formatTime(total || 0)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12 text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            Loading Assessment Reports...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                <FileAudio className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">All Assessment Reports</h1>
                <p className="text-white/80 text-sm">
                  Comprehensive view of all patient assessments
                </p>
              </div>
            </div>
          </div>

        </div>



        {/* Search and Filters */}
        <div className="bg-white rounded-lg p-6 mb-6 shadow-lg">
          <div className="flex flex-col lg:flex-row gap-4 items-end">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by name, ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-4">
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Dates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Dates</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                </SelectContent>
              </Select>
              <Select value={scoreFilter} onValueChange={setScoreFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Scores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Scores</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="mild">Mild</SelectItem>
                  <SelectItem value="moderate">Moderate</SelectItem>
                  <SelectItem value="severe">Severe</SelectItem>
                </SelectContent>
              </Select>
              {/* Search and Clean Duplicates buttons removed as requested */}
            </div>
          </div>
        </div>

        {/* Assessment Reports Table */}
        <Card className="shadow-lg">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">ID</th>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">Photo</th>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">Name</th>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">Date/Time</th>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">Score</th>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">Rating</th>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">Audio</th>
                    <th className="text-left py-4 px-6 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAssessments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-gray-500">
                        No assessment reports found.
                      </td>
                    </tr>
                  ) : (
                    paginatedAssessments.map((assessment, index) => {
                      const assessmentId = assessment._id || `${assessment.patientId}-${index}`;
                      const isPlaying = playingAudio === assessmentId;
                      const progress = audioProgress[assessmentId] || 0;
                      const duration = audioDuration[assessmentId] || 0;
                      const volume = audioVolume[assessmentId] ?? 1;

                      return (
                        <tr key={assessmentId} className="border-b hover:bg-gray-50">
                          <td className="py-4 px-6 font-medium">{assessment.caseNumber}</td>
                          <td className="py-4 px-6">
                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                              {assessment.patientPhoto ? (
                                <img 
                                  src={`http://localhost:7860/api/patient-photo/${assessment.patientPhoto}`} 
                                  alt={assessment.patientName}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    console.log('Photo load error for:', assessment.patientPhoto);
                                    e.currentTarget.style.display = 'none';
                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                  }}
                                />
                              ) : null}
                              <User className={`h-5 w-5 text-gray-400 ${assessment.patientPhoto ? 'hidden' : ''}`} />
                            </div>
                          </td>
                          <td className="py-4 px-6 font-medium">{assessment.patientName}</td>
                          <td className="py-4 px-6 text-gray-600">
                            {new Date(assessment.timestamp).toLocaleString()}
                          </td>
                          <td className="py-4 px-6 font-medium">
                            {assessment.score ? assessment.score.toFixed(2) : 'N/A'}
                          </td>
                          <td className="py-4 px-6">
                            <Badge className={`${getRatingColor(assessment.rating)} border-0`}>
                              {assessment.rating?.toUpperCase() || 'N/A'}
                            </Badge>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="p-1"
                                onClick={() => playAudio(assessmentId, assessment.audioUrl)}
                              >
                                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="p-1"
                                onClick={() => replayAudio(assessmentId, assessment.audioUrl)}
                                title="Replay Audio"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                              <span className="text-sm text-gray-500 min-w-[80px]">
                                {formatProgress(progress, duration)}
                              </span>
                              <div className="w-16 h-1 bg-gray-200 rounded overflow-hidden">
                                <div 
                                  className="h-full bg-blue-500 transition-all duration-100"
                                  style={{ width: duration > 0 ? `${(progress / duration) * 100}%` : '0%' }}
                                />
                              </div>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="p-1"
                                onClick={() => toggleMute(assessmentId)}
                              >
                                {volume > 0 ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="p-1">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                  <DropdownMenuItem onClick={() => downloadAssessmentPDF(assessment)}>
                                    <Download className="h-4 w-4 mr-2" />
                                    Download PDF Report
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => printAssessment(assessment)}>
                                    <Printer className="h-4 w-4 mr-2" />
                                    Print Assessment
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="p-2"
                                onClick={() => editAssessment(assessment)}
                                title="Edit Assessment"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="p-2"
                                onClick={() => downloadAssessmentPDF(assessment)}
                                title="Download PDF Report"
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="p-2"
                                onClick={() => printAssessment(assessment)}
                                title="Print Assessment"
                              >
                                <Printer className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="p-2 text-red-600 hover:text-red-700"
                                onClick={() => {
                                  setAssessmentToDelete(assessment);
                                  setDeleteDialogOpen(true);
                                }}
                                title="Delete Assessment"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Results Summary */}
        <div className="mt-6 text-center">
          <p className="text-white/80">
            Showing {paginatedAssessments.length} of {filteredAssessments.length} assessment reports 
            from {new Set(filteredAssessments.map(a => a.patientId)).size} patients
          </p>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex justify-center">
            <Pagination className="bg-white rounded-lg p-4 shadow-lg">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(currentPage > 1 ? currentPage - 1 : 1)}
                    aria-disabled={currentPage === 1}
                    className="cursor-pointer"
                  />
                </PaginationItem>
                {[...Array(totalPages)].map((_, i) => (
                  <PaginationItem key={i}>
                    <PaginationLink
                      isActive={currentPage === i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      href="#"
                      className="cursor-pointer"
                    >
                      {i + 1}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(currentPage < totalPages ? currentPage + 1 : totalPages)}
                    aria-disabled={currentPage === totalPages}
                    className="cursor-pointer"
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Delete Assessment
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this assessment for {assessmentToDelete?.patientName}? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => assessmentToDelete && deleteAssessment(assessmentToDelete)}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
} 
