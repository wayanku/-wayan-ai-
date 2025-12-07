
import React, { useState, useEffect, useRef } from 'react';
import { Story } from '../types';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface StoryViewerProps {
  stories: Story[];
  initialIndex: number;
  onClose: () => void;
  onView: (storyId: string) => void;
}

const StoryViewer: React.FC<StoryViewerProps> = ({ stories, initialIndex, onClose, onView }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const DURATION = 5000; // 5 seconds per story
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex]);

  useEffect(() => {
    const currentStory = stories[currentIndex];
    if (currentStory && !currentStory.viewed) {
        onView(currentStory.id);
    }

    setProgress(0);
    const step = 100 / (DURATION / 50); // Update every 50ms

    intervalRef.current = window.setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + step;
      });
    }, 50);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [currentIndex, stories]);

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const story = stories[currentIndex];
  if (!story) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center animate-in fade-in duration-300">
      <div className="relative w-full h-full md:max-w-md md:h-[90vh] md:rounded-2xl overflow-hidden bg-slate-900 flex flex-col">
        
        {/* Progress Bars */}
        <div className="absolute top-0 left-0 right-0 z-20 flex gap-1 p-2 pt-safe">
          {stories.map((s, idx) => (
            <div key={s.id} className="h-1 flex-1 bg-white/30 rounded-full overflow-hidden">
              <div 
                className="h-full bg-white transition-all duration-75 ease-linear"
                style={{ 
                  width: idx < currentIndex ? '100%' : idx === currentIndex ? `${progress}%` : '0%' 
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-4 left-0 right-0 z-20 px-4 pt-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={story.userAvatar} alt={story.userName} className="w-8 h-8 rounded-full border border-white" />
            <div className="flex flex-col text-white shadow-sm">
                <span className="text-sm font-semibold leading-none">{story.userName}</span>
                <span className="text-[10px] opacity-80 leading-none mt-1">{new Date(story.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div 
            className={`flex-1 w-full h-full flex items-center justify-center relative ${story.type === 'text' ? `bg-gradient-to-br ${story.color}` : 'bg-black'}`}
            onClick={(e) => {
                const width = e.currentTarget.clientWidth;
                const clickX = e.nativeEvent.offsetX;
                if (clickX < width / 3) handlePrev();
                else handleNext();
            }}
        >
            {story.type === 'image' ? (
                <div className="relative w-full h-full flex items-center justify-center">
                    <img src={story.media} alt="Story" className="w-full h-full object-cover md:object-contain" />
                    {story.content && (
                        <div className="absolute bottom-10 left-0 right-0 p-4 text-center">
                            <span className="bg-black/50 backdrop-blur-md text-white px-4 py-2 rounded-xl text-lg inline-block">
                                {story.content}
                            </span>
                        </div>
                    )}
                </div>
            ) : (
                <div className="px-8 text-center">
                    <p className="text-white text-2xl md:text-3xl font-bold leading-relaxed font-sans drop-shadow-lg">
                        {story.content}
                    </p>
                </div>
            )}
        </div>

        {/* Navigation Overlays (Desktop) */}
        <button 
            onClick={(e) => { e.stopPropagation(); handlePrev(); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white hidden md:block"
        >
            <ChevronLeft size={32} />
        </button>
        <button 
            onClick={(e) => { e.stopPropagation(); handleNext(); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white hidden md:block"
        >
            <ChevronRight size={32} />
        </button>

      </div>
    </div>
  );
};

export default StoryViewer;
