/**
 * ULTIMATE ENTERTAINMENT ENTERPRISES PRESENTS
 * SPLASH SCREEN - Transitions between scenes
 */

import { useState, useEffect } from 'react';
import { Zap, Sparkles } from 'lucide-react';
import { BRAND } from '../../lib/brand';
import { CanonFigure } from '../game/canon/CanonArt';

interface SplashScreenProps {
  onComplete: () => void;
  title?: string;
  subtitle?: string;
  duration?: number;
  backgroundImage?: string;
}

export default function SplashScreen({
  onComplete,
  title = BRAND.title,
  subtitle = BRAND.subtitle,
  duration = 1500,
  backgroundImage = '/models/ruined_city_bg.jpg',
}: SplashScreenProps) {
  const [phase, setPhase] = useState<'enter' | 'hold' | 'exit' | 'done'>('enter');

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase('hold'), 500),
      setTimeout(() => setPhase('exit'), duration),
      setTimeout(() => {
        setPhase('done');
        onComplete();
      }, duration + 500),
    ];

    return () => timers.forEach(clearTimeout);
  }, [duration, onComplete]);

  if (phase === 'done') return null;

  return (
    <div
      className={`fixed inset-0 z-[9998] flex items-center justify-center transition-opacity duration-500 ${
        phase === 'exit' ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(10,10,15,0.92), rgba(25,5,45,0.80)), url('${backgroundImage}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Unified Kai-Jax (all three tails visible) with ember, storm and memory energy converging behind the logo. */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_36%_62%,rgba(249,115,22,.22),transparent_40%),radial-gradient(ellipse_at_64%_60%,rgba(59,130,246,.24),transparent_40%),radial-gradient(ellipse_at_50%_42%,rgba(192,132,252,.3),transparent_48%)]" />
      <CanonFigure id="kaijax" view="three-quarter" eager embers className="absolute bottom-[4%] left-1/2 h-[78%] -translate-x-1/2 opacity-50" />
      {/* Film grain / vignette */}
      <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: 'inset 0 0 180px rgba(0,0,0,0.85)' }} />

      {/* Animated particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${10 + Math.random() * 20}px`,
              height: `${10 + Math.random() * 20}px`,
              background: `radial-gradient(circle, ${
                ['#88d0ff', '#ff6b6b', '#ffd700'][i % 3]
              }80, transparent)`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float ${3 + Math.random() * 2}s infinite ease-in-out`,
              animationDelay: `${Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div
        className={`text-center transition-all duration-500 ${
          phase === 'enter' ? 'scale-110 opacity-0' : phase === 'exit' ? 'scale-90 opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        {/* Icon */}
        <div className="mb-6 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-full blur-2xl opacity-50 animate-pulse" />
          <div className="relative w-24 h-24 mx-auto bg-gradient-to-br from-cyan-400 to-purple-600 rounded-full flex items-center justify-center shadow-2xl border-4 border-cyan-300">
            <Zap className="w-12 h-12 text-white" />
          </div>
        </div>

        {/* Title */}
        <h1
          className="mk-title mk-title-gradient text-5xl sm:text-7xl mb-4"
        >
          {title}
        </h1>

        {/* Subtitle */}
        {subtitle && (
          <p
            className="mk-subtitle text-xl sm:text-2xl"
          >
            {subtitle}
          </p>
        )}

        <p className="mk-caption mt-3 text-xs sm:text-sm text-amber-200/80 uppercase">
          {BRAND.tagline}
        </p>

        {/* Sparkles */}
        <div className="flex justify-center gap-2 mt-6">
          {[...Array(3)].map((_, i) => (
            <Sparkles
              key={i}
              className="w-5 h-5 text-amber-400 animate-pulse"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(180deg); }
        }
      `}</style>
    </div>
  );
}
