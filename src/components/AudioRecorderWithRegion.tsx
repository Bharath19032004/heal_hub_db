import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { RegionSelector, AudioRegion } from "./RegionSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, Play, Square, MicOff, BarChart3, Loader2, Upload, X, Pause, SkipBack, SkipForward, RotateCcw } from "lucide-react";

interface AudioRecorderWithRegionProps {
  selectedPatient?: any;
}

const AudioRecorderWithRegion: React.FC<AudioRecorderWithRegionProps> = ({ selectedPatient }) => {
  const navigate = useNavigate();
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<AudioRegion | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [recordingTime, setRecordingTime] = useState('00:00');
  const [isCalculating, setIsCalculating] = useState(false);
  const [calculationError, setCalculationError] = useState<string | null>(null);
  const [audioSource, setAudioSource] = useState<'recording' | 'upload' | null>(null);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const playbackStartTimeRef = useRef<number>(0);
  const playbackOffsetRef = useRef<number>(0);
  const playbackIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartTimeRef = useRef<number>(0);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
      }
      if (sourceNodeRef.current) {
        try {
          sourceNodeRef.current.stop();
        } catch (error) {
          // Ignore errors if source is already stopped
        }
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  // Initialize empty waveform canvas
  useEffect(() => {
    drawEmptyWaveform();
  }, []);

  // Set duration when audio buffer is loaded
  useEffect(() => {
    if (audioBuffer) {
      setDuration(audioBuffer.duration);
    }
  }, [audioBuffer]);

  // Validate and fix audio state consistency
  const validateAudioState = useCallback(() => {
    if (!audioBuffer) {
      if (isPlaying || isPaused) {
        console.log('No audio buffer but playing/paused state detected, fixing...');
        setIsPlaying(false);
        setIsPaused(false);
      }
      return;
    }
    
    // If we think we're playing but have no audio context or source, fix the state
    if (isPlaying && (!audioContextRef.current || !sourceNodeRef.current)) {
      console.log('Fixing inconsistent audio state - playing but no context/source');
      setIsPlaying(false);
      setIsPaused(false);
    }
    
    // Check if audio context is in a bad state
    if (audioContextRef.current && audioContextRef.current.state === 'closed' && (isPlaying || isPaused)) {
      console.log('Audio context closed but still in playing/paused state, fixing...');
      setIsPlaying(false);
      setIsPaused(false);
    }
  }, [audioBuffer, isPlaying, isPaused]);

  // Handle region selection changes
  useEffect(() => {
    console.log('=== REGION SELECTION CHANGED ===');
    console.log('New region:', selectedRegion);
    console.log('Current playback state - isPlaying:', isPlaying, 'isPaused:', isPaused);
    
    // Always stop playback when region changes to avoid conflicts
    if (isPlaying || isPaused) {
      console.log('Stopping playback due to region change');
      resetAudioState();
    }
    
    // Reset current time to start of new region or beginning
    if (selectedRegion) {
      console.log('Setting current time to region start:', selectedRegion.start);
      setCurrentTime(selectedRegion.start);
    } else {
      console.log('Setting current time to beginning');
      setCurrentTime(0);
    }
    
    console.log('=== REGION SELECTION HANDLING COMPLETE ===');
  }, [selectedRegion]);

  // Validate audio state periodically
  useEffect(() => {
    const interval = setInterval(validateAudioState, 1000);
    return () => clearInterval(interval);
  }, [validateAudioState]);

  // Reset audio state when audio buffer changes
  useEffect(() => {
    if (audioBuffer) {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentTime(0);
    }
  }, [audioBuffer]);

  // Format time helper
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Draw empty waveform
  const drawEmptyWaveform = useCallback(() => {
    if (!waveformCanvasRef.current) return;
    
    const canvas = waveformCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas with gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#f8fafc');
    gradient.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Draw center line
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw time markers
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    const timeMarkers = ['0.0s', '1.0s', '2.0s', '3.0s', '4.0s', '5.0s'];
    timeMarkers.forEach((marker, index) => {
      const x = (index / (timeMarkers.length - 1)) * width;
      ctx.fillText(marker, x, height - 5);
    });

    // Add instruction text when not recording
    if (!isRecording && !audioBuffer) {
      ctx.fillStyle = '#222';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Please record a new audio or upload an existing file to begin assessment', width / 2, height / 2);
    }
  }, [isRecording, audioBuffer]);

  // Helper function to convert AudioBuffer to WAV Blob
  const bufferToWavBlob = useCallback(async (buffer: AudioBuffer): Promise<Blob> => {
    const numOfChan = buffer.numberOfChannels;
    const length = buffer.length * numOfChan * 2 + 44;
    const bufferArray = new ArrayBuffer(length);
    const view = new DataView(bufferArray);

    // Write WAV header
    const writeString = (view: DataView, offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    let offset = 0;
    writeString(view, offset, 'RIFF'); offset += 4;
    view.setUint32(offset, 36 + buffer.length * numOfChan * 2, true); offset += 4;
    writeString(view, offset, 'WAVE'); offset += 4;
    writeString(view, offset, 'fmt '); offset += 4;
    view.setUint32(offset, 16, true); offset += 4;
    view.setUint16(offset, 1, true); offset += 2;
    view.setUint16(offset, numOfChan, true); offset += 2;
    view.setUint32(offset, buffer.sampleRate, true); offset += 4;
    view.setUint32(offset, buffer.sampleRate * numOfChan * 2, true); offset += 4;
    view.setUint16(offset, numOfChan * 2, true); offset += 2;
    view.setUint16(offset, 16, true); offset += 2;
    writeString(view, offset, 'data'); offset += 4;
    view.setUint32(offset, buffer.length * numOfChan * 2, true); offset += 4;

    // Write PCM samples
    for (let i = 0; i < buffer.length; i++) {
      for (let ch = 0; ch < numOfChan; ch++) {
        let sample = buffer.getChannelData(ch)[i];
        sample = Math.max(-1, Math.min(1, sample));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
        offset += 2;
      }
    }

    return new Blob([bufferArray], { type: 'audio/wav' });
  }, []);

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('handleFileUpload called');
    const file = event.target.files?.[0];
    console.log('Selected file:', file);
    if (!file) return;

    // Check if it's an audio file
    if (!file.type.startsWith('audio/')) {
      console.log('Invalid file type:', file.type);
      setCalculationError('Please select a valid audio file.');
      return;
    }

    console.log('Processing audio file:', file.name, file.type, file.size);
    setIsProcessingUpload(true);
    setCalculationError(null);

    try {
      // Clean up any existing audio context first
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      
      const arrayBuffer = await file.arrayBuffer();
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const buffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Create URL for the uploaded file
      const url = URL.createObjectURL(file);
      
      setAudioBuffer(buffer);
      setAudioFile(file);
      setAudioUrl(url);
      setAudioSource('upload');
      setSelectedRegion(null);
      setCurrentTime(0);
      setIsRecording(false);
      
      // Clear the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error processing uploaded file:', error);
      setCalculationError('Error processing audio file. Please try a different file.');
    } finally {
      setIsProcessingUpload(false);
    }
  };

  // Clear audio (reset everything)
  const clearAudio = () => {
    console.log('Clearing audio...');
    
    forceStopPlayback();
    
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    
    // Clean up audio context
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (error) {
        console.log('Error closing audio context:', error);
      }
      audioContextRef.current = null;
    }
    
    if (sourceNodeRef.current) {
      sourceNodeRef.current = null;
    }
    
    setAudioBuffer(null);
    setAudioFile(null);
    setAudioUrl(null);
    setSelectedRegion(null);
    setCurrentTime(0);
    setDuration(0);
    setAudioSource(null);
    setCalculationError(null);
    setIsPlaying(false);
    setIsPaused(false);
    drawEmptyWaveform();
    
    console.log('Audio cleared successfully');
  };

  // Start recording
  const startRecording = async () => {
    try {
      // Clear any existing audio first
      clearAudio();
      
      setIsRecording(true);
      setRecordingTime('00:00');
      setCalculationError(null);
      audioChunksRef.current = [];

      // Start timer
      let seconds = 0;
      const interval = setInterval(() => {
        seconds++;
        const min = String(Math.floor(seconds / 60)).padStart(2, '0');
        const sec = String(seconds % 60).padStart(2, '0');
        setRecordingTime(`${min}:${sec}`);
      }, 1000);
      recordingIntervalRef.current = interval;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Try to use the best available audio format for recording
      let options = {};
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options = { mimeType: 'audio/webm;codecs=opus' };
      } else if (MediaRecorder.isTypeSupported('audio/webm')) {
        options = { mimeType: 'audio/webm' };
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options = { mimeType: 'audio/mp4' };
      }
      
      mediaRecorderRef.current = new MediaRecorder(stream, options);
      console.log('MediaRecorder initialized with options:', options);
      
      // Set up live waveform visualization
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Initialize scrolling waveform variables
      let waveformData: Array<{avg: number; peak: number; rms: number; highFreq: number; lowFreq: number; combined: number}> = [];
      let scrollOffset = 0;
      const pixelsPerSecond = 50; // How many pixels represent one second
      recordingStartTimeRef.current = Date.now(); // Record start time

      // Draw live scrolling waveform
      const draw = () => {
        if (!waveformCanvasRef.current || !analyserRef.current) return;
        
        const canvas = waveformCanvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const width = canvas.width;
        const height = canvas.height;
        const maxDataPoints = Math.floor(width * 2); // Store more data than visible for smooth scrolling

        // Clear canvas with gradient background
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#f0f9ff');
        gradient.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Get current audio data with high-frequency detail
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteTimeDomainData(dataArray);

        // Calculate multiple amplitude characteristics for both low and high-frequency detail
        let sum = 0;
        let peak = 0;
        let rms = 0;
        let highFreqSum = 0;
        let lowFreqSum = 0;
        
        for (let i = 0; i < bufferLength; i++) {
          const sample = (dataArray[i] - 128) / 128.0;
          const absSample = Math.abs(sample);
          
          sum += absSample;
          if (absSample > peak) peak = absSample;
          rms += sample * sample;
          
          // High-frequency component detection (rapid changes)
          if (i > 0) {
            const diff = Math.abs(sample - ((dataArray[i-1] - 128) / 128.0));
            highFreqSum += diff;
          }
          
          // Low-frequency component detection (slow changes)
          if (i > 10 && i < bufferLength - 10) {
            const slowDiff = Math.abs(sample - ((dataArray[i-10] - 128) / 128.0));
            lowFreqSum += slowDiff;
          }
        }
        
        const avgAmplitude = sum / bufferLength;
        rms = Math.sqrt(rms / bufferLength);
        const highFreqComponent = highFreqSum / bufferLength;
        const lowFreqComponent = lowFreqSum / bufferLength;
        
        // Enhanced amplitude with both low and high-frequency characteristics
        const enhancedAmplitude = {
          avg: avgAmplitude,
          peak: peak,
          rms: rms,
          highFreq: highFreqComponent,
          lowFreq: lowFreqComponent,
          combined: avgAmplitude * (1 + rms * 0.5 + highFreqComponent * 0.3 + lowFreqComponent * 0.4)
        };

        // Add new data point with enhanced detail
        waveformData.push(enhancedAmplitude);
        // Keep only the data we need (remove old data)
        if (waveformData.length > maxDataPoints) {
          waveformData.shift();
        }

        // --- Right-to-left scrolling ---
        // The newest data is always at the right edge (vertical line), older data moves left
        // Draw the waveform from right to left
        ctx.save();
        ctx.beginPath();
        let hasPath = false;
        const centerY = height / 2;
        const amplitude = height / 4;
        for (let i = 0; i < waveformData.length; i++) {
          // x=width-2 is the right edge, x decreases for older data
          const x = width - 2 - i * 2;
          if (x < 0) break;
          const dataPoint = waveformData[waveformData.length - 1 - i];
          const mainY = centerY + (dataPoint.combined * amplitude * 0.6 * (Math.random() > 0.5 ? 1 : -1));
          if (!hasPath) {
            ctx.moveTo(x, mainY);
            hasPath = true;
          } else {
            ctx.lineTo(x, mainY);
          }
        }
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Draw center line
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw fixed vertical red line at the right edge
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width - 2, 0);
        ctx.lineTo(width - 2, height);
        ctx.stroke();

        animationFrameRef.current = requestAnimationFrame(draw);
      };

      draw();
      
      mediaRecorderRef.current.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };
      
      mediaRecorderRef.current.onstop = async () => {
        // Clear timer
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current);
          recordingIntervalRef.current = null;
        }

        // Stop live waveform
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }

        try {
          // Create the recorded blob (this will be in the format specified by MediaRecorder)
          const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
          const recordedBlob = new Blob(audioChunksRef.current, { type: mimeType });
          console.log('Recorded blob type:', mimeType, 'size:', recordedBlob.size);
          
          // Convert to AudioBuffer first
          const arrayBuffer = await recordedBlob.arrayBuffer();
          
          // Clean up any existing audio context first
          if (audioContextRef.current) {
            audioContextRef.current.close();
          }
          
          const audioContext = new AudioContext();
          audioContextRef.current = audioContext;
          const buffer = await audioContext.decodeAudioData(arrayBuffer);
          
          // Convert AudioBuffer to proper WAV format
          const wavBlob = await bufferToWavBlob(buffer);
          const file = new File([wavBlob], 'recorded_audio.wav', { type: 'audio/wav' });
          const url = URL.createObjectURL(wavBlob);
          
          setAudioFile(file);
          setAudioUrl(url);
          setAudioSource('recording');
          setAudioBuffer(buffer);
          setSelectedRegion(null);
          setCurrentTime(0);

          console.log('Recording completed and converted to WAV format');
        } catch (error) {
          console.error('Error processing recording:', error);
          setCalculationError('Error processing recording. Please try again.');
        }

        // Close the recording audio context after a delay to avoid conflicts
        setTimeout(() => {
          if (audioCtx) audioCtx.close();
        }, 500);
      };
      
      mediaRecorderRef.current.start();
    } catch (err) {
      console.error('Error starting recording:', err);
      setIsRecording(false);
      setCalculationError('Microphone access denied or not available.');
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }
      // Redraw empty waveform on error
      drawEmptyWaveform();
    }
  };

  // Stop recording
  const stopRecording = () => {
    setIsRecording(false);
    mediaRecorderRef.current?.stop();
    
    // Stop all tracks to release microphone
    mediaRecorderRef.current?.stream?.getTracks().forEach(track => track.stop());
  };

  // Play audio (selected region or full audio) - Completely rewritten for reliability
  const playAudio = async () => {
    if (!audioBuffer) {
      console.error('No audio buffer available');
      return;
    }
    
    console.log('=== STARTING AUDIO PLAYBACK ===');
    console.log('Before play - isPlaying:', isPlaying, 'isPaused:', isPaused);
    console.log('Selected region:', selectedRegion);
    console.log('Current time:', currentTime);
    
    // If paused, resume from current position
    if (isPaused) {
      console.log('Resuming from paused state');
      resumePlayback();
      return;
    }

    // Complete cleanup before starting
    console.log('Performing complete cleanup...');
    resetAudioState();
    
    // Close existing audio context completely
    if (audioContextRef.current) {
      try {
        await audioContextRef.current.close();
        console.log('Previous audio context closed');
      } catch (error) {
        console.log('Error closing previous context:', error);
      }
      audioContextRef.current = null;
    }

    // Wait for cleanup to complete
    await new Promise(resolve => setTimeout(resolve, 200));

    // Determine playback parameters
    let startTime = 0;
    let endTime = audioBuffer.duration;
    
    if (selectedRegion) {
      startTime = selectedRegion.start;
      endTime = selectedRegion.end;
      console.log(`Playing region: ${startTime}s to ${endTime}s`);
    } else {
      console.log('Playing full audio');
    }

    const playDuration = endTime - startTime;
    
    if (playDuration <= 0.1) {
      console.error('Invalid duration:', playDuration);
      return;
    }

    try {
      // Create fresh audio context
      console.log('Creating new audio context...');
      const audioContext = new AudioContext();
      
      // Ensure context is ready
      if (audioContext.state === 'suspended') {
        console.log('Resuming suspended audio context...');
        await audioContext.resume();
      }
      
      if (audioContext.state !== 'running') {
        console.error('Audio context not running:', audioContext.state);
        return;
      }
      
      audioContextRef.current = audioContext;
      console.log('Audio context ready, state:', audioContext.state);

      // Create and configure audio source
      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      sourceNodeRef.current = source;
      
      // Connect to destination
      source.connect(audioContext.destination);
      console.log('Audio source connected');

      // Set UI state
      setIsPlaying(true);
      setIsPaused(false);
      setCurrentTime(startTime);

      // Start playback
      console.log('Starting audio source...');
      source.start(0, startTime, playDuration);
      
      // Record start time for position tracking
      playbackStartTimeRef.current = audioContext.currentTime;
      playbackOffsetRef.current = 0;

      console.log('Audio playback started successfully');

      // Position tracking
      const updateTime = () => {
        if (!audioContextRef.current || audioContextRef.current.state !== 'running') {
          console.log('Audio context not running, stopping updates');
          if (playbackIntervalRef.current) {
            clearInterval(playbackIntervalRef.current);
            playbackIntervalRef.current = null;
          }
          return;
        }
        
        const elapsed = audioContextRef.current.currentTime - playbackStartTimeRef.current;
        const newTime = startTime + elapsed;
        
        if (newTime >= endTime) {
          console.log('Playback completed');
          resetAudioState();
          setCurrentTime(startTime);
        } else {
          setCurrentTime(newTime);
        }
      };

      // Start position tracking
      playbackIntervalRef.current = setInterval(updateTime, 50);

      // Handle playback end
      source.onended = () => {
        console.log('Audio source ended');
        resetAudioState();
        setCurrentTime(startTime);
      };

      console.log('=== AUDIO PLAYBACK SETUP COMPLETE ===');
      
    } catch (error) {
      console.error('Critical error in playAudio:', error);
      resetAudioState();
      
      // Try to recover by closing the context
      if (audioContextRef.current) {
        try {
          await audioContextRef.current.close();
        } catch (closeError) {
          console.log('Error closing context after failure:', closeError);
        }
        audioContextRef.current = null;
      }
    }
  };

  // Pause playback
  const pausePlayback = () => {
    console.log('Pausing playback...');
    
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch (error) {
        console.log('Error stopping source for pause:', error);
      }
      sourceNodeRef.current = null;
    }
    
    if (playbackIntervalRef.current) {
      clearInterval(playbackIntervalRef.current);
      playbackIntervalRef.current = null;
    }
    
    setIsPlaying(false);
    setIsPaused(true);
    console.log('Playback paused');
  };

  // Resume playback
  const resumePlayback = () => {
    console.log('Resuming playback...');
    if (!audioBuffer) {
      console.error('No audio buffer for resume');
      return;
    }
    
    setIsPaused(false);
    playAudio();
  };

  // Reset audio state completely
  const resetAudioState = () => {
    console.log('=== RESETTING AUDIO STATE ===');
    
    // Stop any playback
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch (error) {
        console.log('Source already stopped or disconnected');
      }
      sourceNodeRef.current = null;
    }
    
    // Clear intervals
    if (playbackIntervalRef.current) {
      clearInterval(playbackIntervalRef.current);
      playbackIntervalRef.current = null;
    }
    
    // Reset all state
    setIsPlaying(false);
    setIsPaused(false);
    
    // Reset timing references
    playbackStartTimeRef.current = 0;
    playbackOffsetRef.current = 0;
    
    console.log('Audio state reset completed');
  };

  // Force stop playback (more aggressive cleanup)
  const forceStopPlayback = () => {
    console.log('Force stopping playback...');
    resetAudioState();
    console.log('Playback stopped and cleaned up');
  };

  // Stop playback
  const stopPlayback = () => {
    forceStopPlayback();
    
    // Reset to beginning of region or full audio
    if (selectedRegion) {
      setCurrentTime(selectedRegion.start);
    } else {
      setCurrentTime(0);
    }
  };

  // Skip backward (-5 seconds)
  const skipBackward = () => {
    console.log('Skipping backward...');
    const minTime = selectedRegion ? selectedRegion.start : 0;
    const newTime = Math.max(minTime, currentTime - 5);
    setCurrentTime(newTime);
    
    if (isPlaying) {
      console.log('Restarting playback after skip backward');
      resetAudioState();
      setTimeout(() => playAudio(), 150);
    }
  };

  // Skip forward (+5 seconds)
  const skipForward = () => {
    console.log('Skipping forward...');
    const maxTime = selectedRegion ? selectedRegion.end : duration;
    const newTime = Math.min(maxTime, currentTime + 5);
    setCurrentTime(newTime);
    
    if (isPlaying) {
      console.log('Restarting playback after skip forward');
      resetAudioState();
      setTimeout(() => playAudio(), 150);
    }
  };

  // Calculate hypernasality score
  const calculateHypernasalityScore = useCallback(async () => {
    if (!audioFile || !audioBuffer) {
      setCalculationError('No audio file available for analysis.');
      return;
    }

    if (!selectedPatient || !(selectedPatient.id || selectedPatient._id)) {
              setCalculationError('Please select a patient to analyze and save the hypernasality score.');
      return;
    }

    setIsCalculating(true);
    setCalculationError(null);

    try {
      let fileToSend = audioFile;
      let regionInfo = null;

      // If a region is selected, crop the audio to that region
      if (selectedRegion) {
        const start = Math.floor(selectedRegion.start * audioBuffer.sampleRate);
        const end = Math.floor(selectedRegion.end * audioBuffer.sampleRate);
        const length = end - start;

        if (length > 0) {
          const cropped = audioContextRef.current?.createBuffer(
            audioBuffer.numberOfChannels, 
            length, 
            audioBuffer.sampleRate
          ) || new AudioContext().createBuffer(
            audioBuffer.numberOfChannels, 
            length, 
            audioBuffer.sampleRate
          );

          for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
            cropped.copyToChannel(audioBuffer.getChannelData(ch).slice(start, end), ch);
          }

          const wav = await bufferToWavBlob(cropped);
          fileToSend = new File([wav], 'audio_region.wav', { type: 'audio/wav' });
          regionInfo = { start: selectedRegion.start, end: selectedRegion.end };
        }
      }

      const token = localStorage.getItem('token');
      const patientId = selectedPatient.id || selectedPatient._id;
      const formData = new FormData();
      formData.append('audio', fileToSend);
      
      if (regionInfo) {
        formData.append('regionStart', regionInfo.start.toString());
        formData.append('regionEnd', regionInfo.end.toString());
      }

      const response = await fetch(`http://localhost:7860/api/patients/${patientId}/nasality-score`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        // Navigate to assessment results with all relevant info
        navigate('/assessment-results', {
          state: {
            score: data.score,
            rating: data.rating,
            audioUrl: audioUrl,
            audioFile: fileToSend,
            patient: selectedPatient,
            assessmentId: data.assessmentId || null,
            region: regionInfo,
            audioSource: audioSource,
            isFromRegionSelector: true
          }
        });
      } else {
        setCalculationError(data.error || 'Failed to calculate hypernasality score.');
      }
    } catch (error: any) {
              setCalculationError(error.message || 'Network error occurred while calculating hypernasality score.');
    } finally {
      setIsCalculating(false);
    }
  }, [audioFile, audioBuffer, selectedRegion, selectedPatient, audioUrl, audioSource, navigate, bufferToWavBlob]);

  return (
    <Card className="mb-6">
      <CardHeader>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Hidden file input - Always render to ensure ref is attached */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileUpload}
          className="hidden"
          onClick={(e) => console.log('File input clicked', e)}
        />
        
        {/* Show fullscreen message before audio is loaded or recording starts */}
        {(!audioBuffer && !isRecording) && (
          <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontWeight: 'bold', fontSize: '2rem', textAlign: 'center', marginBottom: '2rem' }}>
              Please record a new audio or upload an existing file to begin assessment
            </span>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <Button 
                onClick={startRecording} 
                disabled={isPlaying || isCalculating || isProcessingUpload}
                className="flex items-center gap-2"
              >
                <Mic className="h-4 w-4" />
                Start Recording
              </Button>
              <Button 
                onClick={() => {
                  console.log('Upload button (first) clicked');
                  console.log('fileInputRef.current:', fileInputRef.current);
                  fileInputRef.current?.click();
                }}
                disabled={isPlaying || isCalculating || isProcessingUpload}
                variant="outline"
                className="flex items-center gap-2"
              >
                {isProcessingUpload ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {isProcessingUpload ? 'Processing...' : 'Upload Audio File'}
              </Button>
            </div>
          </div>
        )}
        {/* Only show controls and waveform if audio is present or recording */}
        {(audioBuffer || isRecording) && (
          <>
            {/* Audio source selection */}
            <div className={((!audioBuffer && !isRecording) || isRecording ? "flex gap-2 items-center flex-wrap" : "") + (audioBuffer && !isRecording ? " mt-0 !mb-0 !space-y-0" : "")}> {/* Remove all vertical spacing above Clear Audio */}
              {!audioBuffer && !isRecording && (
                <>
                  <Button 
                    onClick={startRecording} 
                    disabled={isPlaying || isCalculating || isProcessingUpload}
                    className="flex items-center gap-2"
                  >
                    <Mic className="h-4 w-4" />
                    Start Recording
                  </Button>
                  <Button 
                    onClick={() => {
                      console.log('Upload button clicked');
                      console.log('fileInputRef.current:', fileInputRef.current);
                      fileInputRef.current?.click();
                    }}
                    disabled={isPlaying || isCalculating || isProcessingUpload}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    {isProcessingUpload ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {isProcessingUpload ? 'Processing...' : 'Upload Audio File'}
                  </Button>
                </>
              )}
              
              {isRecording && (
                <>
                  <Button 
                    onClick={stopRecording}
                    variant="destructive"
                    className="flex items-center gap-2"
                  >
                    <MicOff className="h-4 w-4" />
                    Stop Recording
                  </Button>
                  {/* Remove timer from button row */}
                </>
              )}

              {audioBuffer && !isRecording && (
                <Button 
                  onClick={clearAudio}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <X className="h-4 w-4" />
                  Clear Audio
                </Button>
              )}
            </div>

            {/* Audio source info */}
            {audioBuffer && audioSource && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="text-gray-700 text-sm">
                  <strong>Audio Source:</strong> {audioSource === 'recording' ? 'Recorded Audio' : 'Uploaded File'}
                  {audioFile && ` (${audioFile.name})`}
                  <br />
                  <strong>Duration:</strong> {formatTime(duration)}
                </p>
              </div>
            )}

            {/* Error display */}
            {calculationError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-700 text-sm">{calculationError}</p>
              </div>
            )}

            {/* Unified Waveform with Region Selection */}
            <div className="bg-white rounded-lg border-2 border-gray-200 p-4 w-full" style={{ position: 'relative' }}> {/* w-full for full width, relative for overlay */}
              {/* Overlay for recording text and timer */}
              {isRecording && (
                <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 2, textAlign: 'left' }}>
                  <div style={{ color: '#ef4444', fontFamily: 'Inter, Arial, sans-serif', fontWeight: 'bold', fontSize: 22 }}>
                    Recording in progress
                  </div>
                  <div style={{ color: '#111', fontFamily: 'Inter, Arial, sans-serif', fontWeight: 'normal', fontSize: 16, marginTop: 4 }}>
                    {recordingTime}
                  </div>
                </div>
              )}
              {/* Show RegionSelector when audio is available and not recording */}
              {audioBuffer && !isRecording ? (
                <RegionSelector
                  audioBuffer={audioBuffer}
                  onRegionSelect={(region) => {
                    setSelectedRegion(region);
                  }}
                  selectedRegion={selectedRegion}
                  currentTime={currentTime}
                  isPlaying={isPlaying}
                  scrollable={true}
                  width={undefined} // Remove fixed width
                  height={400} // Increased height
                />
              ) : (
                <canvas
                  ref={waveformCanvasRef}
                  width={undefined} // Remove fixed width
                  height={400} // Increased height
                  className="w-full border border-gray-200 rounded"
                  style={{ width: '100%', height: '400px' }} // Full width, increased height
                />
              )}
              
              {/* Region info display */}
              {audioBuffer && !isRecording && (
                <div className="mt-3 text-center">
                  {selectedRegion ? (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                      <div className="text-blue-700 font-semibold text-sm flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        Selected Region: {formatTime(selectedRegion.start)} - {formatTime(selectedRegion.end)}
                      </div>
                      <div className="text-blue-600 text-xs mt-1">
                        Duration: {formatTime(selectedRegion.end - selectedRegion.start)} • Ready for analysis
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2">
                      <div className="text-gray-600 text-sm">
                        No region selected - Full audio will be analyzed
                      </div>
                      <div className="text-gray-500 text-xs mt-1">
                        Duration: {formatTime(duration)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Audio playback controls */}
            {audioBuffer && !isRecording && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-center space-x-2 mb-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={stopPlayback}
                    disabled={!isPlaying && !isPaused}
                    className="flex items-center gap-1"
                  >
                    <Square className="h-4 w-4" />
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={skipBackward}
                    disabled={isCalculating}
                    className="flex items-center gap-1"
                  >
                    <SkipBack className="h-4 w-4" />
                    -5s
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={skipForward}
                    disabled={isCalculating}
                    className="flex items-center gap-1"
                  >
                    <SkipForward className="h-4 w-4" />
                    +5s
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={isPlaying ? pausePlayback : playAudio}
                    disabled={isCalculating}
                    className="flex items-center gap-1"
                  >
                    {isPlaying && !isPaused ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                  
                  {isRecording && (
                    <div className="flex items-center gap-2 ml-4">
                      <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                      <span className="text-red-600 font-medium">REC</span>
                    </div>
                  )}
                </div>
                
                {/* Time display */}
                <div className="text-center text-sm text-gray-600">
                  {formatTime(currentTime)} / {formatTime(duration)}
                  {selectedRegion && (
                    <span className="ml-2 text-blue-600">
                      (Region: {formatTime(selectedRegion.start)} - {formatTime(selectedRegion.end)})
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Action buttons and analysis info */}
            {audioBuffer && !isRecording && (
              <>
                <div className="flex gap-2 flex-wrap">
                  <Button 
                    onClick={calculateHypernasalityScore} 
                    disabled={isPlaying || isCalculating}
                    className={`flex items-center gap-2 ${selectedRegion ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'}`}
                  >
                    {isCalculating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <BarChart3 className="h-4 w-4" />
                    )}
                    {isCalculating ? 'Calculating...' : selectedRegion ? 'Calculate Score (Selected Region)' : 'Calculate Score (Full Audio)'}
                  </Button>
                  <Button 
                    onClick={() => {
                      console.log('=== DEBUG INFO ===');
                      console.log('isPlaying:', isPlaying);
                      console.log('isPaused:', isPaused);
                      console.log('audioBuffer:', !!audioBuffer);
                      console.log('audioContext:', !!audioContextRef.current, audioContextRef.current?.state);
                      console.log('sourceNode:', !!sourceNodeRef.current);
                      console.log('selectedRegion:', selectedRegion);
                      console.log('currentTime:', currentTime);
                      console.log('duration:', duration);
                      console.log('playbackStartTime:', playbackStartTimeRef.current);
                      console.log('playbackOffset:', playbackOffsetRef.current);
                      console.log('==================');
                    }}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    Debug
                  </Button>
                  <Button 
                    onClick={() => {
                      console.log('Manual reset triggered');
                      resetAudioState();
                      if (selectedRegion) {
                        setCurrentTime(selectedRegion.start);
                      } else {
                        setCurrentTime(0);
                      }
                    }}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    Reset
                  </Button>
                  <Button 
                    onClick={() => {
                      console.log('=== FORCE PLAY TEST ===');
                      resetAudioState();
                      setTimeout(() => {
                        console.log('Attempting forced play...');
                        playAudio();
                      }, 300);
                    }}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    Force Play
                  </Button>
                </div>
                
                {/* Analysis info */}
                {selectedRegion ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <h4 className="text-blue-800 font-semibold text-sm">Selected Region Analysis</h4>
                    </div>
                    <div className="text-blue-700 text-sm space-y-1">
                      <div><strong>Time Range:</strong> {formatTime(selectedRegion.start)} - {formatTime(selectedRegion.end)}</div>
                      <div><strong>Duration:</strong> {formatTime(selectedRegion.end - selectedRegion.start)}</div>
                      <div className="text-blue-600 italic mt-2">
                        ✓ The hypernasality score will be calculated for this selected region only.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <h4 className="text-green-800 font-semibold text-sm">Full Audio Analysis</h4>
                    </div>
                    <div className="text-green-700 text-sm space-y-1">
                      <div><strong>Duration:</strong> {formatTime(duration)}</div>
                      <div className="text-green-600 italic mt-2">
                        ✓ The hypernasality score will be calculated for the entire audio recording.
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default AudioRecorderWithRegion; 
