"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { charIndexToTokenIndex, speak } from "@/lib/tts/speaker";
import { getAvailability, selectVoice } from "@/lib/tts/voices";
import type { SpeechStatus } from "@/types";
import type { VoiceAvailability } from "@/lib/tts/voices";

export interface SpeechCard {
  id: string;
  text: string;
  tokens: string[];
}

interface UseSpeechOptions {
  cards: SpeechCard[];
  contextKey: string;
  rate: number;
  onRateChange: (rate: number) => void;
}

export function useSpeech({ cards, contextKey, rate, onRateChange }: UseSpeechOptions) {
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [activeCardIndex, setActiveCardIndex] = useState<number | null>(null);
  const [activeTokenIndex, setActiveTokenIndex] = useState<number | null>(null);
  const [mode, setMode] = useState<"boundary" | "timing">("boundary");
  const [availability, setAvailability] = useState<VoiceAvailability>(() => getAvailability(true));
  const cardsRef = useRef(cards);
  const rateRef = useRef(rate);
  const generationRef = useRef(0);
  const fallbackTimerRef = useRef<number | null>(null);
  const fallbackStateRef = useRef({ pending: false, deadline: 0, remainingMs: 0 });
  const statusRef = useRef(status);

  useEffect(() => {
    cardsRef.current = cards;
    rateRef.current = rate;
  }, [cards, rate]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const clearTimers = useCallback(() => {
    if (fallbackTimerRef.current !== null) window.clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    generationRef.current += 1;
    clearTimers();
    fallbackStateRef.current.pending = false;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
    setActiveCardIndex(null);
    setActiveTokenIndex(null);
    setMode("boundary");
  }, [clearTimers]);

  useEffect(() => {
    const timer = window.setTimeout(reset, 0);
    return () => {
      window.clearTimeout(timer);
      generationRef.current += 1;
      clearTimers();
      fallbackStateRef.current.pending = false;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [contextKey, clearTimers, reset]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const update = () => setAvailability(getAvailability());
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, []);

  function playCard(cardIndex: number) {
    const generation = generationRef.current;
    const card = cardsRef.current[cardIndex];
    if (!card) {
      reset();
      return;
    }
    clearTimers();
    fallbackStateRef.current.pending = false;
    setActiveCardIndex(cardIndex);
    setActiveTokenIndex(null);
    setStatus("playing");
    setMode("boundary");
    const voice = selectVoice(window.speechSynthesis.getVoices());
    setAvailability(getAvailability());

    function showFallbackStatus() {
      if (generation !== generationRef.current || statusRef.current !== "playing") return;
      fallbackStateRef.current.pending = false;
      fallbackTimerRef.current = null;
      setActiveTokenIndex(null);
      setMode("timing");
    }

    function scheduleFallback(delayMs: number) {
      fallbackStateRef.current = {
        pending: true,
        deadline: performance.now() + delayMs,
        remainingMs: delayMs,
      };
      fallbackTimerRef.current = window.setTimeout(showFallbackStatus, delayMs);
    }

    const utterance = speak(card.text, {
      voice,
      rate: rateRef.current,
      onStart: () => {
        if (generation !== generationRef.current) return;
        scheduleFallback(1200);
      },
      onBoundary: (charIndex) => {
        if (generation !== generationRef.current || statusRef.current !== "playing") return;
        const index = charIndexToTokenIndex(card.text, card.tokens, charIndex);
        if (index === null) return;
        clearTimers();
        fallbackStateRef.current.pending = false;
        setMode("boundary");
        setActiveTokenIndex(index);
      },
      onEnd: () => {
        if (generation !== generationRef.current) return;
        clearTimers();
        if (cardIndex + 1 < cardsRef.current.length) playCard(cardIndex + 1);
        else reset();
      },
      onError: () => {
        if (generation !== generationRef.current) return;
        clearTimers();
        setStatus("error");
        setActiveTokenIndex(null);
      },
    });
    if (!utterance) setStatus("unavailable");
  }

  function play() {
    if (!getAvailability().supported || cardsRef.current.length === 0) return;
    reset();
    playCard(0);
  }

  const pause = useCallback(() => {
    if (statusRef.current !== "playing") return;
    statusRef.current = "paused";
    window.speechSynthesis.pause();
    if (fallbackStateRef.current.pending) {
      fallbackStateRef.current.remainingMs = Math.max(0, fallbackStateRef.current.deadline - performance.now());
    }
    clearTimers();
    setStatus("paused");
  }, [clearTimers]);

  function resume() {
    if (statusRef.current !== "paused") return;
    statusRef.current = "playing";
    window.speechSynthesis.resume();
    if (fallbackStateRef.current.pending) {
      const generation = generationRef.current;
      const { remainingMs } = fallbackStateRef.current;
      fallbackStateRef.current.deadline = performance.now() + remainingMs;
      fallbackTimerRef.current = window.setTimeout(() => {
        fallbackStateRef.current.pending = false;
        fallbackTimerRef.current = null;
        if (generation === generationRef.current && statusRef.current === "playing") {
          setActiveTokenIndex(null);
          setMode("timing");
        }
      }, remainingMs);
    }
    setStatus("playing");
  }

  function setRate(nextRate: number) {
    reset();
    onRateChange(nextRate);
  }

  return { status, activeCardIndex, activeTokenIndex, mode, availability, play, pause, resume, stop: reset, setRate };
}
