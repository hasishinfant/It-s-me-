import { useState, useEffect, useRef, useCallback } from 'react';

interface IWindowWithSpeech extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export interface UseFantaVoiceOptions {
  onSpeechResult?: (transcript: string) => void;
  onListeningStateChange?: (isListening: boolean) => void;
  onSpeakingStateChange?: (isSpeaking: boolean) => void;
  onSpeechError?: () => void;
}

function cleanSpokenText(rawText: string): string {
  return rawText
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#*`_~→←]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function useFantaVoice(options: UseFantaVoiceOptions = {}) {
  const {
    onSpeechResult,
    onListeningStateChange,
    onSpeakingStateChange,
    onSpeechError,
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMutedState] = useState(false);
  const [hasSTTSupport, setHasSTTSupport] = useState(false);
  const [hasTTSSupport, setHasTTSSupport] = useState(false);

  const isMutedRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const sequenceCancelledRef = useRef(false);
  const speakTimeoutRef = useRef<number | null>(null);

  const onSpeechResultRef = useRef(onSpeechResult);
  const onListeningStateChangeRef = useRef(onListeningStateChange);
  const onSpeakingStateChangeRef = useRef(onSpeakingStateChange);
  const onSpeechErrorRef = useRef(onSpeechError);

  useEffect(() => {
    onSpeechResultRef.current = onSpeechResult;
    onListeningStateChangeRef.current = onListeningStateChange;
    onSpeakingStateChangeRef.current = onSpeakingStateChange;
    onSpeechErrorRef.current = onSpeechError;
  }, [onSpeechResult, onListeningStateChange, onSpeakingStateChange, onSpeechError]);

  const setIsMuted = useCallback((value: boolean | ((prev: boolean) => boolean)) => {
    setIsMutedState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      isMutedRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const win = window as IWindowWithSpeech;
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      setHasSTTSupport(Boolean(SpeechRec));
      setHasTTSSupport('speechSynthesis' in window);

      if ('speechSynthesis' in window) {
        const updateVoices = () => {
          voicesRef.current = window.speechSynthesis.getVoices();
        };
        updateVoices();
        window.speechSynthesis.onvoiceschanged = updateVoices;
      }
    }

    return () => {
      sequenceCancelledRef.current = true;
      if (speakTimeoutRef.current !== null) {
        window.clearTimeout(speakTimeoutRef.current);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup abort
        }
      }
    };
  }, []);

  useEffect(() => {
    onListeningStateChangeRef.current?.(isListening);
  }, [isListening]);

  useEffect(() => {
    onSpeakingStateChangeRef.current?.(isSpeaking);
  }, [isSpeaking]);

  const pickVoice = useCallback((): SpeechSynthesisVoice | undefined => {
    const voices = voicesRef.current.length
      ? voicesRef.current
      : window.speechSynthesis.getVoices();
    return (
      voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Natural') ||
            v.name.includes('Google') ||
            v.name.includes('Samantha') ||
            v.name.includes('Rishi') ||
            v.name.includes('Daniel') ||
            v.name.includes('Serena'))
      ) || voices.find((v) => v.lang.startsWith('en'))
    );
  }, []);

  const stopSpeaking = useCallback(() => {
    sequenceCancelledRef.current = true;
    if (speakTimeoutRef.current !== null) {
      window.clearTimeout(speakTimeoutRef.current);
      speakTimeoutRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    }
    activeUtteranceRef.current = null;
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (rawText: string, onEndCallback?: () => void) => {
      if (
        isMutedRef.current ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        onEndCallback?.();
        return;
      }

      const cleanText = cleanSpokenText(rawText);
      if (!cleanText) {
        onEndCallback?.();
        return;
      }

      sequenceCancelledRef.current = false;
      if (speakTimeoutRef.current !== null) {
        window.clearTimeout(speakTimeoutRef.current);
      }
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }

      speakTimeoutRef.current = window.setTimeout(() => {
        if (sequenceCancelledRef.current || isMutedRef.current) {
          onEndCallback?.();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(cleanText);
        activeUtteranceRef.current = utterance;

        const preferredVoice = pickVoice();
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        utterance.rate = 1.02;
        utterance.pitch = 1.04;

        utterance.onstart = () => {
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          activeUtteranceRef.current = null;
          setIsSpeaking(false);
          onEndCallback?.();
        };

        utterance.onerror = () => {
          activeUtteranceRef.current = null;
          setIsSpeaking(false);
          onEndCallback?.();
        };

        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utterance);
      }, 30);
    },
    [pickVoice]
  );

  const speakSequence = useCallback(
    (
      steps: Array<{ section: string; line: string }>,
      onStepStart?: (section: string, line: string, index: number) => void,
      onComplete?: () => void
    ) => {
      stopSpeaking();
      sequenceCancelledRef.current = false;

      if (!steps.length) {
        onComplete?.();
        return;
      }

      const runStep = (index: number) => {
        if (sequenceCancelledRef.current || index >= steps.length) {
          setIsSpeaking(false);
          onComplete?.();
          return;
        }

        const step = steps[index];
        onStepStart?.(step.section, step.line, index);

        if (
          isMutedRef.current ||
          typeof window === 'undefined' ||
          !('speechSynthesis' in window)
        ) {
          speakTimeoutRef.current = window.setTimeout(() => runStep(index + 1), 2800);
          return;
        }

        const cleanText = cleanSpokenText(step.line);
        if (!cleanText) {
          runStep(index + 1);
          return;
        }

        speakTimeoutRef.current = window.setTimeout(() => {
          if (sequenceCancelledRef.current || isMutedRef.current) {
            setIsSpeaking(false);
            onComplete?.();
            return;
          }

          const utterance = new SpeechSynthesisUtterance(cleanText);
          activeUtteranceRef.current = utterance;
          const preferredVoice = pickVoice();
          if (preferredVoice) utterance.voice = preferredVoice;
          utterance.rate = 1.02;
          utterance.pitch = 1.04;

          utterance.onstart = () => setIsSpeaking(true);
          utterance.onend = () => {
            activeUtteranceRef.current = null;
            if (!sequenceCancelledRef.current) {
              runStep(index + 1);
            }
          };
          utterance.onerror = () => {
            activeUtteranceRef.current = null;
            setIsSpeaking(false);
            onComplete?.();
          };

          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utterance);
        }, 120);
      };

      runStep(0);
    },
    [pickVoice, stopSpeaking]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (onResult?: (transcript: string) => void) => {
      if (typeof window === 'undefined') return;

      const win = window as IWindowWithSpeech;
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!SpeechRec) {
        onSpeechErrorRef.current?.();
        return;
      }

      stopSpeaking();

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }

      try {
        const recognition = new SpeechRec();
        recognition.lang = 'en-US';
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event: any) => {
          const transcript = event.results?.[0]?.[0]?.transcript;
          if (transcript) {
            onSpeechResultRef.current?.(transcript);
            onResult?.(transcript);
          }
        };

        recognition.onerror = () => {
          setIsListening(false);
          onSpeechErrorRef.current?.();
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setIsListening(false);
        onSpeechErrorRef.current?.();
      }
    },
    [stopSpeaking]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stopSpeaking();
      }
      return next;
    });
  }, [setIsMuted, stopSpeaking]);

  return {
    isListening,
    isSpeaking,
    isMuted,
    hasSTTSupport,
    hasTTSSupport,
    startListening,
    stopListening,
    speak,
    speakSequence,
    stopSpeaking,
    toggleMute,
    setIsMuted,
  };
}
