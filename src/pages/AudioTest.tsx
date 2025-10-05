import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';

export default function AudioTest() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const testAudioUrl = 'http://localhost:7860/api/patient-audio/27689d9c-6e52-4650-83e1-628311718897_CASE-003_2025-07-08.wav';

  const handlePlayPause = () => {
    if (!audioElement) {
      const audio = new Audio(testAudioUrl);
      audio.crossOrigin = 'anonymous';
      
      audio.addEventListener('loadedmetadata', () => {
        console.log('Audio metadata loaded, duration:', audio.duration);
        setDuration(audio.duration);
      });

      audio.addEventListener('timeupdate', () => {
        setCurrentTime(audio.currentTime);
      });

      audio.addEventListener('ended', () => {
        setIsPlaying(false);
        setCurrentTime(0);
      });

      audio.addEventListener('error', (e) => {
        console.error('Audio error:', e);
        alert('Audio error occurred. Check console for details.');
      });

      audio.addEventListener('canplay', () => {
        console.log('Audio can play');
      });

      audio.addEventListener('loadstart', () => {
        console.log('Audio load started');
      });

      audio.addEventListener('loadeddata', () => {
        console.log('Audio data loaded');
      });

      setAudioElement(audio);
      
      audio.play().then(() => {
        console.log('Audio playback started');
        setIsPlaying(true);
      }).catch((error) => {
        console.error('Failed to start audio playback:', error);
        alert('Failed to start audio playback. Check console for details.');
      });
    } else {
      if (isPlaying) {
        audioElement.pause();
        setIsPlaying(false);
      } else {
        audioElement.play().then(() => {
          setIsPlaying(true);
        }).catch((error) => {
          console.error('Failed to resume audio playback:', error);
        });
      }
    }
  };

  const handleMute = () => {
    if (audioElement) {
      audioElement.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioElement) {
      const newTime = (parseFloat(e.target.value) / 100) * duration;
      audioElement.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 p-8">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Audio Playback Test</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600">
              <p>Testing audio URL: {testAudioUrl}</p>
              <p>Status: {audioElement ? 'Audio element created' : 'No audio element'}</p>
              <p>Duration: {formatTime(duration)}</p>
              <p>Current Time: {formatTime(currentTime)}</p>
            </div>

            <div className="flex items-center gap-4">
              <Button onClick={handlePlayPause} className="flex items-center gap-2">
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Pause' : 'Play'}
              </Button>

              <Button onClick={handleMute} variant="outline" className="flex items-center gap-2">
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {isMuted ? 'Unmute' : 'Mute'}
              </Button>
            </div>

            {duration > 0 && (
              <div className="space-y-2">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={duration > 0 ? (currentTime / duration) * 100 : 0}
                  onChange={handleSeek}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>
            )}

            <div className="mt-4 p-4 bg-gray-100 rounded">
              <h3 className="font-semibold mb-2">Debug Information:</h3>
              <ul className="text-sm space-y-1">
                <li>• Audio URL: {testAudioUrl}</li>
                <li>• Audio Element: {audioElement ? 'Created' : 'Not created'}</li>
                <li>• Playing: {isPlaying ? 'Yes' : 'No'}</li>
                <li>• Muted: {isMuted ? 'Yes' : 'No'}</li>
                <li>• Duration: {duration.toFixed(2)}s</li>
                <li>• Current Time: {currentTime.toFixed(2)}s</li>
              </ul>
            </div>

            <div className="mt-4">
              <h3 className="font-semibold mb-2">Direct Audio Element Test:</h3>
              <audio controls src={testAudioUrl} className="w-full">
                Your browser does not support the audio element.
              </audio>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 
