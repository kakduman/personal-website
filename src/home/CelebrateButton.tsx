// src/home/CelebrateButton.tsx
//
// The Celebrate button. A short press throws confetti from the pointer and counts
// a celebration; holding it for 800 ms opens /celebrate. The behaviour is carried
// over unchanged from the original homepage. Do not change the timing, the
// counting or the route.

import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { useBadges } from '../context/BadgeContext';

const LONG_PRESS_DURATION = 800; // milliseconds

interface Props {
  className?: string;
  colors?: string[];
  children?: React.ReactNode;
}

const CelebrateButton: React.FC<Props> = ({
  className,
  colors = ['#00cccc', '#0088cc', '#00cc66'],
  children = 'Celebrate',
}) => {
  const { registerCelebration } = useBadges();
  const navigate = useNavigate();
  const longPressTimer = useRef<number | null>(null);
  const isLongPress = useRef(false);

  const triggerConfetti = (event: React.MouseEvent<HTMLButtonElement>) => {
    const { clientX, clientY } = event;
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { x: clientX / window.innerWidth, y: clientY / window.innerHeight },
      colors,
    });
  };

  const handleDown = () => {
    isLongPress.current = false;
    longPressTimer.current = window.setTimeout(() => {
      isLongPress.current = true;
      navigate('/celebrate');
    }, LONG_PRESS_DURATION);
  };

  const handleUp = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    if (!isLongPress.current) {
      registerCelebration();
      triggerConfetti(event);
    }
  };

  const handleLeave = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    isLongPress.current = false;
  };

  return (
    <button
      type="button"
      className={className}
      onMouseDown={handleDown}
      onMouseUp={handleUp}
      onMouseLeave={handleLeave}
      onTouchStart={handleDown as any}
      onTouchEnd={handleUp as any}
    >
      {children}
    </button>
  );
};

export default CelebrateButton;
