import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  lazy,
  Suspense,
} from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  X,
  Bot,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import type { FantaCharacterState } from './FantaAvatar3D';
import { FantaAvatarFallback } from './FantaAvatarFallback';
import { useFantaVoice } from './useFantaVoice';
import {
  EXACT_FIRST_GREETING,
  FANTA_QUICK_TOPICS,
  getFantaPortfolioResponse,
  type SessionMessage,
} from './fantaKnowledge';

const FantaAvatar3D = lazy(() => import('./FantaAvatar3D'));

interface FantaCompanionProps {
  onScrollToSection?: (sectionId: string) => void;
  activeSection?: string;
}

type AnchorCorner = 'bottom-right' | 'bottom-left' | 'top-right';

const SECTION_CORNERS: Record<string, AnchorCorner> = {
  hero: 'bottom-right',
  work: 'bottom-left',
  index: 'bottom-right',
  services: 'bottom-left',
  stack: 'bottom-right',
  about: 'bottom-left',
  contact: 'top-right',
};

function getCornerOffset(
  corner: AnchorCorner,
  vw: number,
  vh: number
): { x: number; y: number } {
  const widgetWidth = 148;
  const widgetHeight = 186;
  const padX = vw < 640 ? 14 : 28;
  const padBottom = vw < 640 ? 16 : 24;
  const padTop = vw < 640 ? 84 : 96;

  if (corner === 'bottom-left') {
    return {
      x: padX,
      y: Math.max(padTop, vh - widgetHeight - padBottom),
    };
  }
  if (corner === 'top-right') {
    return {
      x: Math.max(padX, vw - widgetWidth - padX),
      y: padTop,
    };
  }
  return {
    x: Math.max(padX, vw - widgetWidth - padX),
    y: Math.max(padTop, vh - widgetHeight - padBottom),
  };
}

export const FantaCompanion: React.FC<FantaCompanionProps> = ({
  onScrollToSection,
  activeSection = 'hero',
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [characterState, setCharacterState] =
    useState<FantaCharacterState>('idle');
  const [isHovered, setIsHovered] = useState(false);
  const [hasActivated, setHasActivated] = useState(false);
  const [useFallback2D, setUseFallback2D] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [lastReply, setLastReply] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [viewport, setViewport] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1280,
    vh: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const sessionHistoryRef = useRef<SessionMessage[]>([]);
  const hasGreetedOnceRef = useRef(false);
  const dragMetaRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const {
    isListening,
    isSpeaking,
    isMuted,
    hasSTTSupport,
    startListening,
    stopListening,
    speak,
    speakSequence,
    stopSpeaking,
    toggleMute,
    setIsMuted,
  } = useFantaVoice({
    onSpeechResult: (transcript) => {
      handleConversation(transcript);
    },
    onListeningStateChange: (listening) => {
      if (listening) {
        setCharacterState('listening');
      } else {
        setCharacterState((prev) => (prev === 'listening' ? 'idle' : prev));
      }
    },
    onSpeakingStateChange: (speaking) => {
      if (speaking) {
        setCharacterState('speaking');
      } else {
        setCharacterState((prev) =>
          prev === 'speaking' || prev === 'greeting' ? 'idle' : prev
        );
      }
    },
    onSpeechError: () => {
      setCharacterState('error');
      setTimeout(() => setCharacterState('idle'), 1500);
    },
  });

  // Track viewport size for responsive floating positions
  useEffect(() => {
    const handleResize = () => {
      setViewport({ vw: window.innerWidth, vh: window.innerHeight });
      setDragPos(null);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Reset manual drag position when user scrolls across sections so Fanta moves naturally around the app
  useEffect(() => {
    setDragPos(null);
  }, [activeSection]);

  // Check WebGL & reduced motion preferences
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      if (!gl || prefersReducedMotion) {
        setUseFallback2D(true);
      }
    } catch {
      setUseFallback2D(true);
    }

    const clearSessionMemory = () => {
      sessionHistoryRef.current = [];
    };
    window.addEventListener('beforeunload', clearSessionMemory);
    return () => {
      window.removeEventListener('beforeunload', clearSessionMemory);
      clearSessionMemory();
    };
  }, []);

  const navigateToSection = useCallback(
    (sectionId: string) => {
      setDragPos(null);
      setCharacterState('navigating');
      setTimeout(() => {
        if (onScrollToSection) {
          onScrollToSection(sectionId);
        } else {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
        setTimeout(() => {
          setCharacterState((prev) =>
            prev === 'navigating' ? 'speaking' : prev
          );
        }, 550);
      }, 120);
    },
    [onScrollToSection]
  );

  // Handles voice or text queries: uses local LLM when available on localhost,
  // and seamlessly falls back to the built-in portfolio knowledge engine in production.
  const handleConversation = useCallback(
    async (rawInput: string) => {
      const query = rawInput.trim();
      if (!query) return;

      setHasActivated(true);
      setIsMuted(false);
      setCharacterState('thinking');

      const fallbackResult = getFantaPortfolioResponse(query);

      // If this is a full single-pass tour ("resume everything"), execute the moving guided tour once
      if (fallbackResult.tourSteps && fallbackResult.tourSteps.length > 0) {
        setLastReply(fallbackResult.reply);
        sessionHistoryRef.current = [
          ...sessionHistoryRef.current,
          { role: 'user' as const, content: query },
          { role: 'assistant' as const, content: fallbackResult.reply },
        ].slice(-8);

        speakSequence(
          fallbackResult.tourSteps,
          (section, line) => {
            setLastReply(line);
            navigateToSection(section);
          },
          () => {
            setCharacterState('idle');
          }
        );
        return;
      }

      let finalReply = fallbackResult.reply;
      let targetSection = fallbackResult.targetSection;

      const isLocalHost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1');

      if (isLocalHost) {
        try {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: query,
              history: sessionHistoryRef.current,
            }),
            signal: AbortSignal.timeout(2500),
          });
          if (response.ok) {
            const data = await response.json();
            if (data?.available && typeof data.reply === 'string' && data.reply) {
              finalReply = data.reply;
              if (data.targetSection) {
                targetSection = data.targetSection;
              }
            }
          }
        } catch {
          // Seamless fallback to client-side portfolio response
        }
      }

      sessionHistoryRef.current = [
        ...sessionHistoryRef.current,
        { role: 'user' as const, content: query },
        { role: 'assistant' as const, content: finalReply },
      ].slice(-8);

      setLastReply(finalReply);

      if (targetSection) {
        navigateToSection(targetSection);
      }

      setCharacterState('speaking');
      speak(finalReply, () => setCharacterState('idle'));
    },
    [navigateToSection, setIsMuted, speak, speakSequence]
  );

  // First click activates Fanta and speaks greeting ONCE; subsequent clicks toggle listening or open quick pad
  const handleCharacterClick = () => {
    if (dragMetaRef.current.moved) {
      dragMetaRef.current.moved = false;
      return;
    }

    if (!hasActivated && !hasGreetedOnceRef.current) {
      hasGreetedOnceRef.current = true;
      setHasActivated(true);
      setIsMuted(false);
      setIsPanelOpen(true);
      setCharacterState('greeting');
      setLastReply(EXACT_FIRST_GREETING);
      sessionHistoryRef.current = [
        { role: 'assistant', content: EXACT_FIRST_GREETING },
      ];
      speak(EXACT_FIRST_GREETING, () => setCharacterState('idle'));
      return;
    }

    if (isSpeaking) {
      stopSpeaking();
      if (hasSTTSupport) {
        startListening();
      } else {
        setCharacterState('idle');
      }
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    if (hasSTTSupport) {
      startListening();
    } else {
      setIsPanelOpen((prev) => !prev);
    }
  };

  const handleMicToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasActivated(true);
    setIsMuted(false);
    if (isListening) {
      stopListening();
    } else {
      stopSpeaking();
      startListening();
    }
  };

  const handleStopOrMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSpeaking) {
      stopSpeaking();
      setCharacterState('idle');
    } else {
      toggleMute();
    }
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    stopSpeaking();
    stopListening();
    setIsPanelOpen(false);
    sessionHistoryRef.current = [];
    setCharacterState('idle');
    setIsMinimized(true);
  };

  const handleQuickPromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setTextInput('');
    handleConversation(trimmed);
  };

  const corner = SECTION_CORNERS[activeSection] || 'bottom-right';
  const basePos = getCornerOffset(corner, viewport.vw, viewport.vh);
  const currentPos = dragPos ?? basePos;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, form')) return;
    dragMetaRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: currentPos.x,
      originY: currentPos.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMetaRef.current.active) return;
    const dx = e.clientX - dragMetaRef.current.startX;
    const dy = e.clientY - dragMetaRef.current.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragMetaRef.current.moved = true;
    }
    const maxX = Math.max(12, viewport.vw - 156);
    const maxY = Math.max(76, viewport.vh - 190);
    setDragPos({
      x: Math.min(maxX, Math.max(12, dragMetaRef.current.originX + dx)),
      y: Math.min(maxY, Math.max(76, dragMetaRef.current.originY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragMetaRef.current.active = false;
    setIsDragging(false);
  };

  if (isMinimized) {
    return (
      <button
        type="button"
        onClick={() => setIsMinimized(false)}
        aria-label="Open Fanta voice assistant"
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-white text-black border-2 border-black shadow-[4px_4px_0px_#000] flex items-center justify-center cursor-pointer hover:bg-[#FAFF00] transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
      >
        <Bot className="w-5 h-5" />
      </button>
    );
  }

  const alignPanelRight = currentPos.x > viewport.vw / 2;
  const openPanelBelow = currentPos.y < viewport.vh * 0.38;

  return (
    <div
      style={{
        transform: `translate3d(${currentPos.x}px, ${currentPos.y}px, 0)`,
        transition: isDragging
          ? 'none'
          : 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="fixed top-0 left-0 z-50 flex flex-col items-center pointer-events-none select-none"
    >
      {/* ── EXPANDABLE QUICK ASK / GUIDED TOUR POPOVER ── */}
      {isPanelOpen && (
        <div
          className={`pointer-events-auto absolute ${
            openPanelBelow ? 'top-full mt-2' : 'bottom-full mb-2'
          } ${
            alignPanelRight ? 'right-0' : 'left-0'
          } w-72 sm:w-80 bg-white border-2 border-black shadow-[6px_6px_0px_#000] p-3.5 space-y-3 z-50`}
        >
          <div className="flex items-center justify-between border-b-2 border-black pb-2">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-black uppercase text-black">
              <Sparkles className="w-3.5 h-3.5 text-black" />
              <span>FANTA VOICE GUIDE</span>
            </div>
            <button
              type="button"
              onClick={() => setIsPanelOpen(false)}
              aria-label="Close Fanta guide panel"
              className="p-0.5 hover:bg-[#FAFF00] border border-transparent hover:border-black cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {lastReply && (
            <p className="font-body text-xs text-neutral-800 leading-relaxed bg-[#F4F4F0] border border-black p-2.5">
              {lastReply}
            </p>
          )}

          {/* Quick Question Chips */}
          <div className="flex flex-wrap gap-1.5">
            {FANTA_QUICK_TOPICS.map((topic) => (
              <button
                key={topic.label}
                type="button"
                onClick={() => handleConversation(topic.query)}
                className="px-2 py-1 bg-[#FAFF00] hover:bg-black hover:text-white text-black border border-black font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors"
              >
                {topic.label}
              </button>
            ))}
          </div>

          {/* Text Ask Input */}
          <form onSubmit={handleQuickPromptSubmit} className="flex gap-1.5">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Ask about Hasish..."
              maxLength={200}
              aria-label="Ask Fanta a question"
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#F4F4F0] border border-black font-mono text-xs text-black focus:outline-none focus:bg-white"
            />
            <button
              type="submit"
              aria-label="Ask Fanta"
              className="px-2.5 py-1.5 bg-black text-[#FAFF00] border border-black hover:bg-[#FAFF00] hover:text-black cursor-pointer flex items-center justify-center"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* ── ANIMATED DRAGGABLE 3D CHARACTER ── */}
      <div
        className="pointer-events-auto relative flex flex-col items-center group cursor-grab active:cursor-grabbing focus:outline-none"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleCharacterClick}
        aria-label={
          !hasActivated
            ? 'Activate Fanta voice companion'
            : isSpeaking
            ? 'Interrupt Fanta and speak'
            : isListening
            ? 'Stop listening'
            : 'Speak to Fanta'
        }
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCharacterClick();
          }
        }}
      >
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 transition-transform duration-300 group-hover:scale-105">
          <div
            className={`absolute inset-2 rounded-full transition-all duration-500 pointer-events-none ${
              characterState === 'listening'
                ? 'bg-sky-400/35 blur-md scale-110 animate-pulse'
                : characterState === 'speaking' || characterState === 'greeting'
                ? 'bg-[#FAFF00]/40 blur-md scale-105 animate-pulse'
                : characterState === 'thinking'
                ? 'bg-neutral-400/30 blur-md scale-105 animate-pulse'
                : characterState === 'error'
                ? 'bg-neutral-500/20 blur-sm'
                : isHovered
                ? 'bg-black/10 blur-md'
                : 'opacity-0'
            }`}
          />

          {useFallback2D ? (
            <FantaAvatarFallback state={characterState} isHovered={isHovered} />
          ) : (
            <Suspense
              fallback={
                <FantaAvatarFallback
                  state={characterState}
                  isHovered={isHovered}
                />
              }
            >
              <FantaAvatar3D state={characterState} isHovered={isHovered} />
            </Suspense>
          )}
        </div>
      </div>

      {/* ── VOICE & GUIDE CONTROLS ── */}
      <div
        role="toolbar"
        aria-label="Fanta voice controls"
        className="pointer-events-auto mt-1 flex items-center gap-1.5 bg-white/95 backdrop-blur-sm border-2 border-black px-2 py-1 rounded-full shadow-[3px_3px_0px_#000]"
      >
        {/* 1. Microphone Activation */}
        <button
          type="button"
          onClick={handleMicToggle}
          disabled={!hasSTTSupport}
          aria-label={isListening ? 'Deactivate microphone' : 'Activate microphone'}
          aria-pressed={isListening}
          title={
            hasSTTSupport
              ? isListening
                ? 'Stop listening'
                : 'Speak to Fanta'
              : 'Voice input unavailable in this browser'
          }
          className={`w-8 h-8 rounded-full border border-black flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black ${
            isListening
              ? 'bg-sky-400 text-black animate-pulse scale-105'
              : hasSTTSupport
              ? 'bg-[#FAFF00] hover:bg-black hover:text-white text-black'
              : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
          }`}
        >
          {isListening ? (
            <MicOff className="w-3.5 h-3.5" />
          ) : (
            <Mic className="w-3.5 h-3.5" />
          )}
        </button>

        {/* 2. Stop Speaking or Mute / Unmute */}
        <button
          type="button"
          onClick={handleStopOrMute}
          aria-label={
            isSpeaking
              ? 'Stop speaking'
              : isMuted
              ? 'Unmute voice output'
              : 'Mute voice output'
          }
          aria-pressed={isMuted}
          className={`w-8 h-8 rounded-full border border-black flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black ${
            isSpeaking
              ? 'bg-[#FAFF00] hover:bg-black hover:text-white text-black'
              : isMuted
              ? 'bg-neutral-200 text-neutral-600 hover:bg-black hover:text-white'
              : 'bg-[#F4F4F0] hover:bg-black hover:text-white text-black'
          }`}
        >
          {isSpeaking ? (
            <Square className="w-3 h-3 fill-current" />
          ) : isMuted ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>

        {/* 3. Open Quick Questions / Guided Tour Pad */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsPanelOpen((prev) => !prev);
          }}
          aria-label="Open Fanta quick questions"
          aria-expanded={isPanelOpen}
          className={`w-8 h-8 rounded-full border border-black flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black ${
            isPanelOpen
              ? 'bg-black text-[#FAFF00]'
              : 'bg-[#F4F4F0] hover:bg-[#FAFF00] text-black'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
        </button>

        {/* 4. Close / Minimise Control */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Minimise Fanta"
          className="w-8 h-8 rounded-full border border-black bg-[#F4F4F0] hover:bg-black hover:text-white text-black flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
export default FantaCompanion;
