import { useState, useEffect } from 'react';

// Modal lifecycle hook ensuring DOM presence during exit transition.
export function useModalAnimation(isOpen: boolean, durationMs: number = 200) {
  const [mounted, setMounted] = useState<boolean>(isOpen);
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    let unmountTimer: ReturnType<typeof setTimeout> | undefined;
    let animFrame: number | undefined;
    let animTimer: ReturnType<typeof setTimeout> | undefined;

    if (isOpen) {
      setMounted(true);
      // Apply active transition class on next animation frame.
      if (typeof requestAnimationFrame !== 'undefined') {
        animFrame = requestAnimationFrame(() => {
          setActive(true);
        });
      } else {
        animTimer = setTimeout(() => {
          setActive(true);
        }, 16);
      }
    } else {
      setActive(false);
      unmountTimer = setTimeout(() => {
        setMounted(false);
      }, durationMs);
    }

    return () => {
      if (animFrame !== undefined && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(animFrame);
      }
      if (animTimer !== undefined) {
        clearTimeout(animTimer);
      }
      if (unmountTimer) {
        clearTimeout(unmountTimer);
      }
    };
  }, [isOpen, durationMs]);

  return { mounted, active };
}
