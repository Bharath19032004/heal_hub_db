import React, { useRef, useEffect, useState, useCallback } from 'react';

export interface AudioRegion {
  start: number;
  end: number;
}

interface RegionSelectorProps {
  audioBuffer: AudioBuffer;
  onRegionSelect: (region: AudioRegion | null) => void;
  selectedRegion: AudioRegion | null;
  currentTime: number;
  isPlaying: boolean;
  width?: number;
  height?: number;
  scrollable?: boolean;
}

export const RegionSelector: React.FC<RegionSelectorProps> = ({
  audioBuffer,
  onRegionSelect,
  selectedRegion,
  currentTime,
  isPlaying,
  width = 800,
  height = 120,
  scrollable = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [dragEnd, setDragEnd] = useState<number | null>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(width);
  const animationFrameRef = useRef<number | null>(null);

  const getCanvasCoordinates = useCallback((e: React.MouseEvent | MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const x = (e.clientX - rect.left) * scaleX;
    
    return { x: Math.max(0, Math.min(canvas.width, x)) };
  }, []);

  // Auto-scroll during playback
  useEffect(() => {
    if (!scrollable || !isPlaying || !audioBuffer) return;

    const updateScroll = () => {
      const pixelsPerSecond = 100;
      const targetScrollOffset = currentTime * pixelsPerSecond - viewportWidth / 2;
      const maxScroll = Math.max(0, audioBuffer.duration * pixelsPerSecond - viewportWidth);
      
      setScrollOffset(Math.max(0, Math.min(maxScroll, targetScrollOffset)));
      
      if (isPlaying) {
        animationFrameRef.current = requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [scrollable, isPlaying, currentTime, audioBuffer, viewportWidth]);

  // Handle canvas resize
  useEffect(() => {
    const updateCanvasSize = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth;
        setViewportWidth(Math.min(containerWidth, width));
      }
    };

    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, [width]);

  const drawWaveform = useCallback(() => {
    if (!audioBuffer || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = viewportWidth;
    canvas.height = height;

    // Clear canvas
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#f8fafc');
    gradient.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, viewportWidth, height);

    const duration = audioBuffer.duration;
    const pixelsPerSecond = scrollable ? 100 : viewportWidth / duration; // More pixels per second for scrollable view
    const totalWaveformWidth = scrollable ? duration * pixelsPerSecond : viewportWidth;
    
    // Calculate visible time range
    const visibleStartTime = scrollable ? scrollOffset / pixelsPerSecond : 0;
    const visibleEndTime = scrollable ? (scrollOffset + viewportWidth) / pixelsPerSecond : duration;
    
    // Get audio data
    const channelData = audioBuffer.getChannelData(0);
    const amplitude = height / 3;
    const centerY = height / 2;

    if (scrollable) {
      // Draw scrollable timeline at bottom
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      
      const timeStep = 5; // Show time markers every 5 seconds
      const timePixelStep = timeStep * pixelsPerSecond;
      
      for (let time = 0; time <= duration; time += timeStep) {
        const x = time * pixelsPerSecond - scrollOffset;
        if (x >= 0 && x <= viewportWidth) {
          const timeLabel = `${time}s`;
          ctx.fillText(timeLabel, x, height - 5);
          
          // Draw time tick marks
          ctx.strokeStyle = '#d1d5db';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, height - 15);
          ctx.lineTo(x, height - 10);
          ctx.stroke();
        }
      }
      
      // Draw center line
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(viewportWidth, centerY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw low-frequency base waveform first
    ctx.strokeStyle = '#10b981'; // Green for low frequency
    ctx.lineWidth = 2;
    ctx.beginPath();

    const startSample = Math.floor(visibleStartTime * audioBuffer.sampleRate);
    const endSample = Math.floor(visibleEndTime * audioBuffer.sampleRate);
    const visibleSamples = endSample - startSample;
    
    // Low-frequency: use fewer samples per pixel for smoother, broader curves
    const lowFreqSamplesPerPixel = scrollable ? Math.max(1, Math.floor(visibleSamples / (viewportWidth * 0.5))) : Math.max(1, Math.floor(channelData.length / (viewportWidth * 0.5)));
    const lowFreqPixelStep = 2; // Larger steps for low frequency

    let lowFreqStarted = false;
    
    // Draw low-frequency component
    for (let x = 0; x < viewportWidth; x += lowFreqPixelStep) {
      const timeAtX = scrollable ? visibleStartTime + (x / viewportWidth) * (visibleEndTime - visibleStartTime) : (x / viewportWidth) * duration;
      const sampleIndex = Math.floor(timeAtX * audioBuffer.sampleRate);
      const sampleStart = Math.max(0, sampleIndex - Math.floor(lowFreqSamplesPerPixel / 2));
      const sampleEnd = Math.min(channelData.length, sampleStart + lowFreqSamplesPerPixel);
      
      let sum = 0;
      let sampleCount = 0;
      let lowFreqEnergy = 0;
      
      // Calculate low-frequency characteristics (moving average)
      for (let i = sampleStart; i < sampleEnd; i++) {
        const sample = channelData[i];
        sum += sample;
        sampleCount++;
        
        // Low-frequency energy (slower changes)
        if (i > sampleStart + 10 && i < sampleEnd - 10) {
          const slowChange = Math.abs(channelData[i + 10] - channelData[i - 10]);
          lowFreqEnergy += slowChange;
        }
      }
      
      if (sampleCount > 0) {
        const avgSample = sum / sampleCount;
        lowFreqEnergy = lowFreqEnergy / sampleCount;
        
        // Enhanced low-frequency visualization
        const lowFreqAmplitude = avgSample * (1 + lowFreqEnergy * 2);
        const y = centerY + (lowFreqAmplitude * amplitude * 0.6);
        
        if (!lowFreqStarted) {
          ctx.moveTo(x, y);
          lowFreqStarted = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }

    ctx.stroke();

    // Draw high-frequency detailed waveform overlay
    ctx.strokeStyle = '#6366f1'; // Blue for high frequency
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    
    // High-frequency detail: use more samples per pixel for better resolution
    const highFreqSamplesPerPixel = scrollable ? Math.max(1, Math.floor(visibleSamples / (viewportWidth * 2))) : Math.max(1, Math.floor(channelData.length / (viewportWidth * 2)));
    const highFreqPixelStep = 0.5; // Sub-pixel rendering for smoother curves

    let highFreqStarted = false;
    
    for (let x = 0; x < viewportWidth; x += highFreqPixelStep) {
      const timeAtX = scrollable ? visibleStartTime + (x / viewportWidth) * (visibleEndTime - visibleStartTime) : (x / viewportWidth) * duration;
      const sampleIndex = Math.floor(timeAtX * audioBuffer.sampleRate);
      const sampleStart = Math.max(0, sampleIndex - Math.floor(highFreqSamplesPerPixel / 2));
      const sampleEnd = Math.min(channelData.length, sampleStart + highFreqSamplesPerPixel);
      
      let min = 0;
      let max = 0;
      let rms = 0; // Root Mean Square for better amplitude representation
      let sampleCount = 0;
      
      // Calculate high-frequency characteristics
      for (let i = sampleStart; i < sampleEnd; i++) {
        const sample = channelData[i];
        if (sample < min) min = sample;
        if (sample > max) max = sample;
        rms += sample * sample;
        sampleCount++;
      }
      
      // Enhanced amplitude calculation with RMS
      if (sampleCount > 0) {
        rms = Math.sqrt(rms / sampleCount);
        // Combine min/max with RMS for better detail
        const enhancedMin = min * (1 + rms * 0.3);
        const enhancedMax = max * (1 + rms * 0.3);
        
        const yMin = centerY + (enhancedMin * amplitude * 0.4);
        const yMax = centerY + (enhancedMax * amplitude * 0.4);
        
        if (!highFreqStarted) {
          ctx.moveTo(x, yMin);
          highFreqStarted = true;
        } else {
          ctx.lineTo(x, yMin);
        }
        ctx.lineTo(x, yMax);
      }
    }

    ctx.stroke();

    // Draw additional low and high frequency overlays for selected region
    if (selectedRegion) {
      const pixelsPerSecond = scrollable ? 100 : viewportWidth / duration;
      const regionStartX = scrollable ? (selectedRegion.start * pixelsPerSecond) - scrollOffset : (selectedRegion.start / duration) * viewportWidth;
      const regionEndX = scrollable ? (selectedRegion.end * pixelsPerSecond) - scrollOffset : (selectedRegion.end / duration) * viewportWidth;
      
      if (regionEndX >= 0 && regionStartX <= viewportWidth) {
        const visibleRegionStartX = Math.max(0, regionStartX);
        const visibleRegionEndX = Math.min(viewportWidth, regionEndX);
        
        const regionStartTime = scrollable ? (visibleRegionStartX + scrollOffset) / pixelsPerSecond : (visibleRegionStartX / viewportWidth) * duration;
        const regionEndTime = scrollable ? (visibleRegionEndX + scrollOffset) / pixelsPerSecond : (visibleRegionEndX / viewportWidth) * duration;
        
        // Enhanced low-frequency overlay for selected region
        ctx.strokeStyle = '#059669'; // Darker green for low frequency
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        
        const lowFreqRegionSamplesPerPixel = Math.max(1, Math.floor((regionEndTime - regionStartTime) * audioBuffer.sampleRate / ((visibleRegionEndX - visibleRegionStartX) * 0.5)));
        
        for (let x = visibleRegionStartX; x < visibleRegionEndX; x += 1) {
          const timeAtX = scrollable ? (x + scrollOffset) / pixelsPerSecond : (x / viewportWidth) * duration;
          const sampleIndex = Math.floor(timeAtX * audioBuffer.sampleRate);
          const sampleStart = Math.max(0, sampleIndex - Math.floor(lowFreqRegionSamplesPerPixel / 2));
          const sampleEnd = Math.min(channelData.length, sampleStart + lowFreqRegionSamplesPerPixel);
          
          let sum = 0;
          let lowFreqEnergy = 0;
          let sampleCount = 0;
          
          // Low-frequency analysis with longer time windows
          for (let i = sampleStart; i < sampleEnd; i++) {
            const sample = channelData[i];
            sum += sample;
            sampleCount++;
            
            // Low-frequency energy (very slow changes)
            if (i > sampleStart + 20 && i < sampleEnd - 20) {
              const verySlowChange = Math.abs(channelData[i + 20] - channelData[i - 20]);
              lowFreqEnergy += verySlowChange;
            }
          }
          
          if (sampleCount > 0) {
            const avgSample = sum / sampleCount;
            lowFreqEnergy = lowFreqEnergy / sampleCount;
            
            // Enhanced low-frequency visualization for selected region
            const lowFreqAmplitude = avgSample * (1 + lowFreqEnergy * 3);
            const y = centerY + (lowFreqAmplitude * amplitude * 0.9);
            
            if (x === visibleRegionStartX) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
        }
        
        ctx.stroke();
        
        // High-frequency detail overlay for selected region
        ctx.strokeStyle = '#3b82f6'; // Blue for high frequency
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        
        // Ultra-high frequency sampling for selected region
        const highFreqRegionSamplesPerPixel = Math.max(1, Math.floor((regionEndTime - regionStartTime) * audioBuffer.sampleRate / ((visibleRegionEndX - visibleRegionStartX) * 4)));
        
        for (let x = visibleRegionStartX; x < visibleRegionEndX; x += 0.25) {
          const timeAtX = scrollable ? (x + scrollOffset) / pixelsPerSecond : (x / viewportWidth) * duration;
          const sampleIndex = Math.floor(timeAtX * audioBuffer.sampleRate);
          const sampleStart = Math.max(0, sampleIndex - Math.floor(highFreqRegionSamplesPerPixel / 2));
          const sampleEnd = Math.min(channelData.length, sampleStart + highFreqRegionSamplesPerPixel);
          
          let min = 0;
          let max = 0;
          let rms = 0;
          let highFreqEnergy = 0;
          let sampleCount = 0;
          
          // High-frequency analysis with spectral characteristics
          for (let i = sampleStart; i < sampleEnd; i++) {
            const sample = channelData[i];
            if (sample < min) min = sample;
            if (sample > max) max = sample;
            rms += sample * sample;
            
            // Calculate high-frequency energy (derivative-based)
            if (i > sampleStart && i < sampleEnd - 1) {
              const derivative = Math.abs(channelData[i + 1] - channelData[i - 1]);
              highFreqEnergy += derivative;
            }
            
            sampleCount++;
          }
          
          if (sampleCount > 0) {
            rms = Math.sqrt(rms / sampleCount);
            highFreqEnergy = highFreqEnergy / sampleCount;
            
            // Enhanced detail for selected region with frequency-based enhancement
            const detailFactor = 1.5 + (highFreqEnergy * 2); // Increase detail based on frequency content
            const enhancedMin = min * (1 + rms * detailFactor);
            const enhancedMax = max * (1 + rms * detailFactor);
            
            const yMin = centerY + (enhancedMin * amplitude * 0.5);
            const yMax = centerY + (enhancedMax * amplitude * 0.5);
            
            if (x === visibleRegionStartX) {
              ctx.moveTo(x, yMin);
            } else {
              ctx.lineTo(x, yMin);
            }
            ctx.lineTo(x, yMax);
            
            // Add frequency-based color variation
            if (highFreqEnergy > 0.1) {
              const alpha = Math.min(1, highFreqEnergy * 3);
              ctx.strokeStyle = `rgba(59, 130, 246, ${alpha})`;
            }
          }
        }
        
        ctx.stroke();
        
        // Add dual frequency spectrum visualization at the bottom of selected region
        const spectrumHeight = 20;
        const spectrumY = height - spectrumHeight - 20;
        
        for (let x = visibleRegionStartX; x < visibleRegionEndX; x += 2) {
          const timeAtX = scrollable ? (x + scrollOffset) / pixelsPerSecond : (x / viewportWidth) * duration;
          const sampleIndex = Math.floor(timeAtX * audioBuffer.sampleRate);
          const windowSize = Math.min(512, Math.floor(audioBuffer.sampleRate * 0.01)); // 10ms window
          
          let lowFreqEnergy = 0;
          let highFreqEnergy = 0;
          
          for (let i = 0; i < windowSize && (sampleIndex + i) < channelData.length; i++) {
            const sample = channelData[sampleIndex + i];
            
            // Low frequency energy (slow changes)
            if (i > 10 && i < windowSize - 10) {
              lowFreqEnergy += Math.abs(channelData[sampleIndex + i + 10] - channelData[sampleIndex + i - 10]);
            }
            
            // High frequency energy (fast changes)
            if (i > 0) {
              highFreqEnergy += Math.abs(sample - channelData[sampleIndex + i - 1]);
            }
          }
          
          lowFreqEnergy = lowFreqEnergy / windowSize;
          highFreqEnergy = highFreqEnergy / windowSize;
          
          // Draw low frequency bars (bottom half)
          ctx.fillStyle = 'rgba(16, 185, 129, 0.4)'; // Green for low freq
          const lowFreqBarHeight = Math.min(spectrumHeight / 2, lowFreqEnergy * spectrumHeight * 30);
          ctx.fillRect(x, spectrumY + spectrumHeight - lowFreqBarHeight, 1, lowFreqBarHeight);
          
          // Draw high frequency bars (top half)
          ctx.fillStyle = 'rgba(59, 130, 246, 0.4)'; // Blue for high freq
          const highFreqBarHeight = Math.min(spectrumHeight / 2, highFreqEnergy * spectrumHeight * 50);
          ctx.fillRect(x, spectrumY + (spectrumHeight / 2) - highFreqBarHeight, 1, highFreqBarHeight);
        }
      }
    }

    // Draw selected region
    if (selectedRegion) {
      const pixelsPerSecond = scrollable ? 100 : viewportWidth / duration;
      const startX = scrollable ? (selectedRegion.start * pixelsPerSecond) - scrollOffset : (selectedRegion.start / duration) * viewportWidth;
      const endX = scrollable ? (selectedRegion.end * pixelsPerSecond) - scrollOffset : (selectedRegion.end / duration) * viewportWidth;
      
      // Only draw if visible
      if (endX >= 0 && startX <= viewportWidth) {
        const visibleStartX = Math.max(0, startX);
        const visibleEndX = Math.min(viewportWidth, endX);
        
        // Highlight selected region
        ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
        ctx.fillRect(visibleStartX, 0, visibleEndX - visibleStartX, height);
        
        // Draw region borders
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (startX >= 0 && startX <= viewportWidth) {
          ctx.moveTo(startX, 0);
          ctx.lineTo(startX, height);
        }
        if (endX >= 0 && endX <= viewportWidth) {
          ctx.moveTo(endX, 0);
          ctx.lineTo(endX, height);
        }
        ctx.stroke();
      }
    }

    // Draw drag selection
    if (isDragging && dragStart !== null && dragEnd !== null) {
      const startX = Math.min(dragStart, dragEnd);
      const endX = Math.max(dragStart, dragEnd);
      
      ctx.fillStyle = 'rgba(34, 197, 94, 0.3)';
      ctx.fillRect(startX, 0, endX - startX, height);
      
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.lineTo(startX, height);
      ctx.moveTo(endX, 0);
      ctx.lineTo(endX, height);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw playback position
    if (isPlaying && currentTime > 0) {
      const pixelsPerSecond = scrollable ? 100 : viewportWidth / duration;
      const progressX = scrollable ? (currentTime * pixelsPerSecond) - scrollOffset : (currentTime / duration) * viewportWidth;
      
      // Only draw if visible
      if (progressX >= 0 && progressX <= viewportWidth) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(progressX, 0);
        ctx.lineTo(progressX, height);
        ctx.stroke();
        
        // Draw playhead circle
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(progressX, 10, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, [audioBuffer, viewportWidth, height, selectedRegion, isDragging, dragStart, dragEnd, currentTime, isPlaying, scrollable, scrollOffset]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const coords = getCanvasCoordinates(e);
    if (!coords) return;
    
    setIsDragging(true);
    setDragStart(coords.x);
    setDragEnd(coords.x);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;

    const coords = getCanvasCoordinates(e);
    if (!coords) return;
    
    setDragEnd(coords.x);
  }, [isDragging, getCanvasCoordinates]);

  const handleMouseUp = useCallback(() => {
    if (!isDragging || dragStart === null || dragEnd === null || !audioBuffer) return;

    const startX = Math.min(dragStart, dragEnd);
    const endX = Math.max(dragStart, dragEnd);
    
    // Convert pixel positions to time
    let startTime: number;
    let endTime: number;
    
    if (scrollable) {
      const pixelsPerSecond = 100;
      startTime = (startX + scrollOffset) / pixelsPerSecond;
      endTime = (endX + scrollOffset) / pixelsPerSecond;
    } else {
      startTime = (startX / viewportWidth) * audioBuffer.duration;
      endTime = (endX / viewportWidth) * audioBuffer.duration;
    }
    
    // Only create region if there's a meaningful selection (at least 0.1 seconds)
    if (endTime - startTime > 0.1) {
      onRegionSelect({
        start: Math.max(0, startTime),
        end: Math.min(audioBuffer.duration, endTime),
      });
    }

    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
  }, [isDragging, dragStart, dragEnd, audioBuffer, viewportWidth, scrollable, scrollOffset, onRegionSelect]);

  // Add global mouse event listeners for better drag handling
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleDoubleClick = () => {
    onRegionSelect(null);
  };

  // Handle scroll wheel for horizontal scrolling
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!scrollable || !audioBuffer) return;
    
    e.preventDefault();
    const pixelsPerSecond = 100;
    const maxScroll = Math.max(0, audioBuffer.duration * pixelsPerSecond - viewportWidth);
    const scrollSpeed = 50;
    
    setScrollOffset(prev => {
      const newOffset = prev + (e.deltaY > 0 ? scrollSpeed : -scrollSpeed);
      return Math.max(0, Math.min(maxScroll, newOffset));
    });
  }, [scrollable, audioBuffer, viewportWidth]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!scrollable) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!audioBuffer) return;
      
      const pixelsPerSecond = 100;
      const maxScroll = Math.max(0, audioBuffer.duration * pixelsPerSecond - viewportWidth);
      
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          setScrollOffset(prev => Math.max(0, prev - 100));
          break;
        case 'ArrowRight':
          e.preventDefault();
          setScrollOffset(prev => Math.min(maxScroll, prev + 100));
          break;
        case 'Home':
          e.preventDefault();
          setScrollOffset(0);
          break;
        case 'End':
          e.preventDefault();
          setScrollOffset(maxScroll);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [scrollable, audioBuffer, viewportWidth]);

  return (
    <div className="space-y-2 w-full" ref={containerRef}> {/* w-full for full width */}
      <div className="relative w-full"> {/* w-full for full width */}
        <canvas
          ref={canvasRef}
          className="border border-gray-300 rounded-lg shadow-sm cursor-crosshair hover:shadow-md transition-shadow duration-200 w-full"
          style={{ 
            display: 'block',
            width: '100%', // Always fill parent
            height: `${height}px`
          }}
          width={undefined} // Remove fixed width
          height={height}
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClick}
          onWheel={handleWheel}
          tabIndex={0}
        />
        {scrollable && audioBuffer && (
          <div className="absolute bottom-0 right-0 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded-tl">
            {Math.floor(scrollOffset / 100)}s - {Math.floor((scrollOffset + viewportWidth) / 100)}s / {Math.floor(audioBuffer.duration)}s
          </div>
        )}
      </div>
      {selectedRegion && (
        <div className="flex justify-between text-xs text-gray-500 px-2">
          <span>Start: {selectedRegion.start.toFixed(2)}s</span>
          <span>Duration: {(selectedRegion.end - selectedRegion.start).toFixed(2)}s</span>
          <span>End: {selectedRegion.end.toFixed(2)}s</span>
        </div>
      )}
    </div>
  );
}; 
