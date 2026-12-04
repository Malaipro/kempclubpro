
import React, { useState, useEffect } from 'react';
import { Timer } from 'lucide-react';
import { timeLeftUntil } from '@/lib/intensiveStart';

interface CountdownTimerProps {
  targetTime: number;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({ targetTime }) => {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const currentTime = Date.now();
    setNow(currentTime);
    if (currentTime >= targetTime) return;

    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= targetTime) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetTime]);

  if (now >= targetTime) return null;
  const timeLeft = timeLeftUntil(targetTime, now);

  return (
    <div className="mb-8">
      <p className="text-white/80 mb-2 flex items-center">
        <Timer size={16} className="mr-2" />
        До даты старта (МСК):
      </p>
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="text-3xl font-bold">{timeLeft.days}</div>
          <div className="text-xs text-white/70 mt-1">дней</div>
        </div>
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="text-3xl font-bold">{timeLeft.hours}</div>
          <div className="text-xs text-white/70 mt-1">часов</div>
        </div>
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="text-3xl font-bold">{timeLeft.minutes}</div>
          <div className="text-xs text-white/70 mt-1">минут</div>
        </div>
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="text-3xl font-bold">{timeLeft.seconds}</div>
          <div className="text-xs text-white/70 mt-1">секунд</div>
        </div>
      </div>
    </div>
  );
};
