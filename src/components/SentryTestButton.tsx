import * as Sentry from '@sentry/react';
import { Button } from '@/components/ui/button';
import { useState, useRef, useEffect } from 'react';
import { GripVertical } from 'lucide-react';

/**
 * Test component to verify Sentry error tracking is working
 * This can be added temporarily to test Sentry integration
 */
export function SentryTestButton() {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize position on mount (bottom-right corner)
  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setPosition({
        x: window.innerWidth - rect.width - 16,
        y: window.innerHeight - rect.height - 80
      });
    }
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDragging(true);
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  const handleTestError = () => {
    // This is an intentional error for testing Sentry
    throw new Error('This is a test error from Sentry! If you see this in Sentry dashboard, it means error tracking is working correctly.');
  };

  const handleTestException = () => {
    // Test capturing an exception manually
    try {
      throw new Error('Manual exception test - Sentry should capture this');
    } catch (error) {
      Sentry.captureException(error);
      alert('Exception sent to Sentry! Check your Sentry dashboard.');
    }
  };

  // Only show in development
  if (import.meta.env.PROD) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="fixed z-50 flex flex-col gap-2 p-4 bg-white rounded-lg shadow-lg border cursor-move select-none"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        userSelect: 'none'
      }}
    >
      <div
        onMouseDown={handleMouseDown}
        className="flex items-center gap-2 pb-2 border-b cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="w-4 h-4 text-gray-400" />
        <p className="text-xs font-semibold text-gray-700">Sentry Test</p>
      </div>
      <Button
        onClick={handleTestError}
        variant="destructive"
        size="sm"
        className="text-xs"
      >
        Test Error (Throw)
      </Button>
      <Button
        onClick={handleTestException}
        variant="outline"
        size="sm"
        className="text-xs"
      >
        Test Exception (Capture)
      </Button>
    </div>
  );
}


