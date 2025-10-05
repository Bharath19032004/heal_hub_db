import { useLocation, useNavigate } from 'react-router-dom';
import { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Play, Save, Download, Printer, FileText } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js';
import { generatePatientReportPDF } from '@/utils/generatePatientReportPDF';

const ratingColors = {
  severe: '#ef4444',
  moderate: '#f59e42',
  mild: '#facc15',
  normal: '#22c55e',
};

const ratingLabels = {
  severe: 'SEVERE',
  moderate: 'MODERATE',
  mild: 'MILD',
  normal: 'NORMAL',
};

export default function AssessmentResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveformRef = useRef<HTMLDivElement | null>(null);
  const { score, rating, audioUrl: navAudioUrl, audioFile, patient, assessmentId, region } = location.state || {};
  const [audioUrl, setAudioUrl] = useState(navAudioUrl || '');
  const [comments, setComments] = useState('');
  const [wavesurferInstance, setWavesurferInstance] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAlreadySaved, setIsAlreadySaved] = useState(false);

  useEffect(() => {
    let blobUrl;
    if (audioFile) {
      blobUrl = URL.createObjectURL(audioFile);
      setAudioUrl(blobUrl);
    }
    
    // Check if assessment was already saved (if we have an assessmentId, it means it was saved)
    if (assessmentId) {
      setIsAlreadySaved(true);
    }
    
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [audioFile, assessmentId]);

  useEffect(() => {
    let wavesurfer: WaveSurfer | null = null;
    if (audioUrl && waveformRef.current) {
      wavesurfer = WaveSurfer.create({
        container: waveformRef.current,
        waveColor: '#3b82f6',
        progressColor: '#6366f1',
        height: 80,
        barWidth: 2,
        barRadius: 2,
        cursorWidth: 1,
        cursorColor: '#6366f1',
        plugins: [
          RegionsPlugin.create({
            regions: region ? [{ start: region.start, end: region.end, color: 'rgba(255, 165, 0, 0.3)' }] : [],
            dragSelection: false
          } as any)
        ]
      });
      wavesurfer.load(audioUrl);
      setWavesurferInstance(wavesurfer);

      // Sync WaveSurfer with audio element
      const audio = audioRef.current;
      if (audio) {
        // When audio plays, play WaveSurfer
        const onPlay = () => {
          if (wavesurfer) wavesurfer.play();
        };
        // When audio pauses, pause WaveSurfer
        const onPause = () => {
          if (wavesurfer) wavesurfer.pause();
        };
        // When audio seeks, set WaveSurfer position
        const onSeek = () => {
          if (wavesurfer && audio.duration) {
            wavesurfer.seekTo(audio.currentTime / audio.duration);
          }
        };
        // When WaveSurfer position changes, set audio position (using 'audioprocess' for sync)
        const onWsAudioProcess = (currentTime: number) => {
          if (audio && !audio.paused && audio.duration) {
            const wsTime = wavesurfer ? wavesurfer.getCurrentTime() : 0;
            if (Math.abs(audio.currentTime - wsTime) > 0.05) {
              audio.currentTime = wsTime;
            }
          }
        };
        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);
        audio.addEventListener('seeked', onSeek);
        if (wavesurfer) wavesurfer.on('audioprocess', onWsAudioProcess);
        // Clean up
        return () => {
          audio.removeEventListener('play', onPlay);
          audio.removeEventListener('pause', onPause);
          audio.removeEventListener('seeked', onSeek);
          if (wavesurfer) wavesurfer.un('audioprocess', onWsAudioProcess);
          wavesurfer.destroy();
        };
      }
    }
    return () => {
      if (wavesurfer) wavesurfer.destroy();
    };
  }, [audioUrl, region]);

  // Replay only the selected region
  const handleReplayRegion = () => {
    if (wavesurferInstance && region) {
      wavesurferInstance.play(region.start, region.end);
    }
  };

  // Save assessment to database
  const handleSaveAssessment = async () => {
    if (!patient || score === undefined || !rating) {
      toast({
        title: "Error",
        description: "Missing required assessment data.",
        variant: "destructive",
      });
      return;
    }

    // Check if assessment is already saved
    if (isAlreadySaved || assessmentId) {
      toast({
        title: "Already Saved",
        description: "This assessment has already been saved to the database.",
        variant: "default",
      });
      return;
    }

    // Prevent multiple save operations
    if (isSaving) {
      toast({
        title: "Warning",
        description: "Assessment is already being saved. Please wait.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      const assessmentData = {
        score: score,
        rating: rating,
        timestamp: new Date().toISOString(),
        comments: comments.trim(),
        audioPath: audioFile ? `patient_audio/${patient.caseNumber}_${new Date().toISOString().split('T')[0]}.wav` : undefined
      };

      // If we have an audio file, use the nasality score endpoint
      if (audioFile) {
        const formData = new FormData();
        formData.append('audio', audioFile, `${patient.caseNumber}_${new Date().toISOString().split('T')[0]}.wav`);
        formData.append('comments', comments.trim());
        formData.append('patientId', patient._id || patient.id);
        formData.append('patientName', patient.fullName || patient.name);
        formData.append('caseNumber', patient.caseNumber);

        const response = await fetch(`http://localhost:7860/api/patients/${patient._id || patient.id}/nasality-score`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to save assessment');
        }
      } else {
        // For assessments without audio, we need to manually add to the patient's assessments
        const response = await fetch(`http://localhost:7860/api/patients/${patient._id || patient.id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            $push: {
              assessments: assessmentData
            }
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to save assessment');
        }
      }

      // Set multiple flags for other components to refresh
      localStorage.setItem('assessmentSaved', 'true');
      localStorage.setItem('assessmentUpdated', 'true');
      localStorage.setItem('patientUpdated', 'true');
      
      // Dispatch custom events for real-time updates
      window.dispatchEvent(new CustomEvent('assessmentSaved'));
      window.dispatchEvent(new CustomEvent('assessmentUpdated'));
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'assessmentSaved',
        newValue: 'true',
        storageArea: localStorage
      }));
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'assessmentUpdated',
        newValue: 'true',
        storageArea: localStorage
      }));
      
      toast({
        title: "Success",
        description: "Assessment saved successfully. Dashboard will update automatically.",
      });

      // Clean up flags after a short delay to allow other components to process
      setTimeout(() => {
        localStorage.removeItem('assessmentSaved');
        localStorage.removeItem('assessmentUpdated');
        localStorage.removeItem('patientUpdated');
      }, 1000);

      // Navigate back after successful save with state to trigger refresh
      setTimeout(() => {
        navigate('/dashboard', { 
          state: { 
            refreshData: true, 
            message: 'Assessment saved successfully' 
          } 
        });
      }, 1500);

    } catch (error) {
      console.error('Save error:', error);
      toast({
        title: "Error",
        description: "Failed to save assessment.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Download assessment as PDF
  const handleDownloadPDF = async () => {
    if (!patient || score === undefined || !rating) {
      toast({
        title: "Error",
        description: "Missing required assessment data.",
        variant: "destructive",
      });
      return;
    }

    try {
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;

      const patientData = {
        fullName: patient.fullName || patient.name || 'N/A',
        caseNumber: patient.caseNumber || 'N/A',
        id: patient._id || patient.id,
        age: patient.age || 0,
        gender: patient.gender || 'N/A',
        phoneNumber: patient.phoneNumber || 'N/A',
        doctorName: patient.doctorName || user?.fullName || 'Dr. Doctor',
        photoUrl: patient.photoUrl
      };

      const assessmentData = {
        score: score,
        rating: rating,
        timestamp: new Date().toISOString(),
        comments: comments.trim(),
        audioPath: audioFile ? audioFile.name : ''
      };

      await generatePatientReportPDF({
        patient: patientData,
        assessment: assessmentData,
        doctorName: user?.fullName || 'Dr. Doctor'
      });

      toast({
        title: "Success",
        description: "Assessment report PDF downloaded successfully.",
      });
    } catch (error) {
      console.error('PDF generation error:', error);
      toast({
        title: "Error",
        description: "Failed to generate PDF report.",
        variant: "destructive",
      });
    }
  };

  // Print assessment report
  const handlePrintAssessment = async () => {
    if (!patient || score === undefined || !rating) {
      toast({
        title: "Error",
        description: "Missing required assessment data.",
        variant: "destructive",
      });
      return;
    }

    try {
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;

      const patientData = {
        fullName: patient.fullName || patient.name || 'N/A',
        caseNumber: patient.caseNumber || 'N/A',
        id: patient._id || patient.id,
        age: patient.age || 0,
        gender: patient.gender || 'N/A',
        phoneNumber: patient.phoneNumber || 'N/A',
        doctorName: patient.doctorName || user?.fullName || 'Dr. Doctor',
        photoUrl: patient.photoUrl
      };

      const assessmentData = {
        score: score,
        rating: rating,
        timestamp: new Date().toISOString(),
        comments: comments.trim(),
        audioPath: audioFile ? audioFile.name : ''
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

  // Download audio file
  const handleDownloadAudio = () => {
    if (!audioUrl || !patient) {
      toast({
        title: "Error",
        description: "No audio file available for download.",
        variant: "destructive",
      });
      return;
    }

    try {
      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = `${patient.caseNumber}_${new Date().toISOString().split('T')[0]}.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Success",
        description: "Audio file downloaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download audio file.",
        variant: "destructive",
      });
    }
  };

  const color = ratingColors[rating] || '#ef4444';
  const label = ratingLabels[rating] || 'SEVERE';

  // Determine which segment to highlight based on rating
  const highlightIndex = rating === 'normal' ? 0 : rating === 'mild' ? 2 : rating === 'moderate' ? 3 : 4;
  const barColors = [
    rating === 'normal' ? '#22c55e' : '#bbf7d0',
    rating === 'normal' ? '#22c55e' : '#bbf7d0',
    rating === 'mild' ? '#facc15' : '#fef9c3',
    rating === 'moderate' ? '#f59e42' : '#fed7aa',
    rating === 'severe' ? '#ef4444' : '#fecaca',
  ];



  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10">
      <Button className="mb-8" onClick={() => navigate(-1)}>&larr; Back</Button>
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        {/* Hypersensitivity Pattern */}
        <div className="bg-white rounded-xl shadow p-6 flex flex-col">
          <div className="font-semibold mb-4">HYPERSENSITIVITY PATTERN</div>
          <div className="flex flex-row items-end mb-2">
            {barColors.map((c, i) => (
              <div key={i} className="flex-1 h-8" style={{ background: c, borderRight: i < 4 ? '2px solid #fff' : undefined, opacity: i === highlightIndex ? 1 : 0.5 }} />
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Low</span>
            <span>High</span>
          </div>
          <div className="mt-4">
            <div className="font-bold mb-2">LEGENDS</div>
            <div className="flex flex-wrap gap-4 text-xs">
              <div className="flex items-center gap-1"><span className="w-3 h-3 bg-red-500 inline-block rounded-sm" /> SEVERE</div>
              <div className="flex items-center gap-1"><span className="w-3 h-3 bg-orange-400 inline-block rounded-sm" /> MODERATE</div>
              <div className="flex items-center gap-1"><span className="w-3 h-3 bg-yellow-400 inline-block rounded-sm" /> MILD</div>
              <div className="flex items-center gap-1"><span className="w-3 h-3 bg-green-400 inline-block rounded-sm" /> NORMAL</div>
            </div>
          </div>
        </div>
        {/* Score and Severity */}
        <div className="flex flex-col items-center justify-center bg-white rounded-xl shadow p-6">
          <div className="text-6xl font-bold mb-2">{score !== undefined ? score.toFixed(2) : '--'}</div>
          <div className="text-xl font-bold mb-4" style={{ color }}>{label}</div>
          <div className="flex gap-4">
            <Button variant="outline">Decrease</Button>
            <Button variant="outline">Increase</Button>
          </div>
        </div>
        {/* Audio Analysis */}
        <div className="bg-white rounded-xl shadow p-6 flex flex-col">
          <div className="font-semibold mb-4">AUDIO ANALYSIS</div>
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="flex items-center gap-2 mt-2 flex-col w-full">
              {/* Waveform visualization */}
              <div ref={waveformRef} className="w-full mb-2" style={{ minHeight: 80 }} />
              {/* Visible audio player for review */}
              <audio ref={audioRef} src={audioUrl} controls className="w-full mb-2" />
              <div className="flex gap-2 mt-2">
                <Button size="sm" onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = 0;
                    audioRef.current.load();
                    audioRef.current.play();
                  }
                }}>Replay Full</Button>
                {region && (
                  <Button size="sm" variant="outline" onClick={handleReplayRegion}>Replay Selection</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Clinical Notes */}
      <div className="max-w-4xl w-full bg-white rounded-xl shadow p-6 mb-8">
        <div className="font-semibold mb-2">CLINICAL NOTES</div>
        <textarea className="w-full border rounded p-3 mb-2" maxLength={500} rows={4} placeholder="Write Comments" value={comments} onChange={e => setComments(e.target.value)} />
        <div className="text-xs text-gray-400 mb-2">{comments.length}/500 characters</div>
      </div>

      {/* Action Buttons */}
      <div className="max-w-4xl w-full bg-white rounded-xl shadow p-6 mb-8">
        <div className="font-semibold mb-4">ACTIONS</div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Button 
            onClick={handleSaveAssessment}
            disabled={isSaving || isAlreadySaved || assessmentId}
            className={`${isAlreadySaved || assessmentId ? 'bg-gray-500 hover:bg-gray-600' : 'bg-green-600 hover:bg-green-700'} text-white`}
          >
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? 'Saving...' : (isAlreadySaved || assessmentId) ? 'Already Saved' : 'Save Assessment'}
          </Button>
          
          <Button 
            onClick={handleDownloadPDF}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <FileText className="h-4 w-4 mr-2" />
            Download PDF Report
          </Button>
          
          <Button 
            onClick={handlePrintAssessment}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            <Printer className="h-4 w-4 mr-2" />
            Print Report
          </Button>
          
          <Button 
            onClick={handleDownloadAudio}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            <Download className="h-4 w-4 mr-2" />
            Download Audio
          </Button>
        </div>
      </div>
    </div>
  );
}
