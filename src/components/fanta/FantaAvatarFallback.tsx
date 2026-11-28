import React from 'react';
import type { FantaCharacterState } from './FantaAvatar3D';

interface FallbackProps {
  state?: FantaCharacterState;
  isHovered?: boolean;
  className?: string;
  onClick?: () => void;
}

export const FantaAvatarFallback: React.FC<FallbackProps> = ({
  state = 'idle',
  isHovered = false,
  className = '',
  onClick,
}) => {
  const isBlinking = state === 'idle' && isHovered;
  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';
  const isError = state === 'error';

  return (
    <div
      onClick={onClick}
      className={`relative w-full h-full flex items-center justify-center cursor-pointer select-none ${className}`}
    >
      <svg
        viewBox="0 0 120 130"
        className="w-full h-full filter drop-shadow-[4px_4px_0px_#000000]"
        style={{
          transform: isListening
            ? 'rotate(4deg)'
            : isThinking
            ? 'rotate(-3deg) translateY(-2px)'
            : isSpeaking
            ? 'translateY(-2px)'
            : isError
            ? 'translateY(2px)'
            : 'none',
          transition: 'transform 0.25s ease',
        }}
      >
        {/* Antenna */}
        <line x1="60" y1="28" x2="60" y2="12" stroke="#000" strokeWidth="3" />
        <circle
          cx="60"
          cy="10"
          r="6"
          fill={
            isError
              ? '#94a3b8'
              : isListening
              ? '#38bdf8'
              : isSpeaking
              ? '#FAFF00'
              : '#FAFF00'
          }
          stroke="#000"
          strokeWidth="2.5"
        />

        {/* Ear Pods */}
        <rect
          x="14"
          y="44"
          width="8"
          height="18"
          rx="3"
          fill="#141417"
          stroke="#000"
          strokeWidth="2.5"
        />
        <rect
          x="98"
          y="44"
          width="8"
          height="18"
          rx="3"
          fill="#141417"
          stroke="#000"
          strokeWidth="2.5"
        />

        {/* Outer Head Shell */}
        <rect
          x="20"
          y="28"
          width="80"
          height="64"
          rx="12"
          fill="#141417"
          stroke="#000"
          strokeWidth="3.5"
        />

        {/* Visor Screen */}
        <rect
          x="28"
          y="36"
          width="64"
          height="48"
          rx="8"
          fill="#08080a"
          stroke="#000"
          strokeWidth="2.5"
        />

        {/* Left Eye */}
        <rect
          x="40"
          y={isSpeaking ? '46' : '48'}
          width="12"
          height={isBlinking ? '2' : isError ? '6' : isSpeaking ? '14' : '12'}
          rx={isBlinking ? '1' : '4'}
          fill={isError ? '#94a3b8' : isListening ? '#38bdf8' : '#ffffff'}
          stroke="#000"
          strokeWidth="1.5"
        />

        {/* Right Eye */}
        <rect
          x="68"
          y={isSpeaking ? '46' : '48'}
          width="12"
          height={isBlinking ? '2' : isError ? '6' : isSpeaking ? '14' : '12'}
          rx={isBlinking ? '1' : '4'}
          fill={isError ? '#94a3b8' : isListening ? '#38bdf8' : '#ffffff'}
          stroke="#000"
          strokeWidth="1.5"
        />

        {/* Audio-Reactive Mouth Bar */}
        <rect
          x="52"
          y={isSpeaking ? '66' : '69'}
          width="16"
          height={isSpeaking ? '8' : '3'}
          rx="2"
          fill={isSpeaking ? '#FAFF00' : '#ffffff'}
        />

        {/* Torso / Body */}
        <path
          d="M 38 92 L 82 92 L 76 116 L 44 116 Z"
          fill="#141417"
          stroke="#000"
          strokeWidth="3"
        />

        {/* Chest Core Indicator */}
        <circle
          cx="60"
          cy="104"
          r="5"
          fill={isError ? '#94a3b8' : isListening ? '#38bdf8' : '#FAFF00'}
          stroke="#000"
          strokeWidth="2"
        />

        {/* Floating Arms */}
        <rect
          x="22"
          y="96"
          width="10"
          height="18"
          rx="4"
          fill="#ffffff"
          stroke="#000"
          strokeWidth="2"
        />
        <rect
          x="88"
          y="96"
          width="10"
          height="18"
          rx="4"
          fill="#ffffff"
          stroke="#000"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
};
export default FantaAvatarFallback;
