import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSpeech } from "@/hooks/useSpeech";

const cards = [{ id: "card-1", text: "Satu dua tiga", tokens: ["Satu", "dua", "tiga"] }];

type MockUtterance = {
  onstart: null | (() => void);
  onboundary: null | ((event: { charIndex: number }) => void);
  onend: null | (() => void);
  onerror: null | (() => void);
  rate: number;
  lang: string;
  voice: null;
  text: string;
};

describe("useSpeech", () => {
  let speakMock: ReturnType<typeof vi.fn>;
  let cancelMock: ReturnType<typeof vi.fn>;
  let pauseMock: ReturnType<typeof vi.fn>;
  let resumeMock: ReturnType<typeof vi.fn>;
  let utterances: MockUtterance[];
  let onRateChange: ReturnType<typeof vi.fn<(rate: number) => void>>;

  beforeEach(() => {
    vi.useFakeTimers();
    utterances = [];
    speakMock = vi.fn();
    cancelMock = vi.fn();
    pauseMock = vi.fn();
    resumeMock = vi.fn();
    onRateChange = vi.fn();

    class Utterance {
      onstart = null;
      onboundary = null;
      onend = null;
      onerror = null;
      rate = 1;
      lang = "";
      voice = null;

      constructor(public text: string) {
        utterances.push(this);
      }
    }

    vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speak: speakMock,
        cancel: cancelMock,
        pause: pauseMock,
        resume: resumeMock,
        getVoices: () => [],
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function renderSpeech() {
    return renderHook(() => useSpeech({ cards, contextKey: "test", rate: 1, onRateChange }));
  }

  function play(result: ReturnType<typeof renderSpeech>["result"]) {
    act(() => {
      vi.advanceTimersByTime(0);
      result.current.play();
    });
  }

  function startWithoutBoundary(result: ReturnType<typeof renderSpeech>["result"]) {
    play(result);
    act(() => utterances[0].onstart?.());
    act(() => vi.advanceTimersByTime(1200));
  }

  it("late native boundary membatalkan fallback dan menjadi satu-satunya sumber posisi kata", () => {
    const { result } = renderSpeech();
    startWithoutBoundary(result);
    expect(result.current.mode).toBe("timing");
    expect(result.current.activeTokenIndex).toBeNull();

    act(() => utterances[0].onboundary?.({ charIndex: 5 }));
    expect(result.current.mode).toBe("boundary");
    expect(result.current.activeTokenIndex).toBe(1);
    expect(vi.getTimerCount()).toBe(0);

    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.activeTokenIndex).toBe(1);
    act(() => utterances[0].onboundary?.({ charIndex: 9 }));
    expect(result.current.activeTokenIndex).toBe(2);
    expect(speakMock).toHaveBeenCalledTimes(1);
  });

  it("fallback tanpa boundary tidak menampilkan estimasi highlight per kata", () => {
    const { result } = renderSpeech();
    startWithoutBoundary(result);

    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.mode).toBe("timing");
    expect(result.current.activeCardIndex).toBe(0);
    expect(result.current.activeTokenIndex).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(speakMock).toHaveBeenCalledTimes(1);
  });

  it("pause dan resume pada fallback tidak membuat utterance atau timer baru", () => {
    const { result } = renderSpeech();
    startWithoutBoundary(result);
    const cancelCalls = cancelMock.mock.calls.length;

    act(() => result.current.pause());
    expect(result.current.status).toBe("paused");
    expect(result.current.activeTokenIndex).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(5000));
    expect(pauseMock).toHaveBeenCalledTimes(1);

    act(() => result.current.resume());
    expect(result.current.status).toBe("playing");
    expect(result.current.mode).toBe("timing");
    expect(result.current.activeTokenIndex).toBeNull();
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(cancelMock).toHaveBeenCalledTimes(cancelCalls);
    expect(resumeMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("pause sebelum fallback mempertahankan sisa waktu lalu resume tanpa audio baru", () => {
    const { result } = renderSpeech();
    play(result);
    act(() => utterances[0].onstart?.());
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.pause());
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.mode).toBe("boundary");

    act(() => result.current.resume());
    act(() => vi.advanceTimersByTime(699));
    expect(result.current.mode).toBe("boundary");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.mode).toBe("timing");
    expect(result.current.activeTokenIndex).toBeNull();
    expect(speakMock).toHaveBeenCalledTimes(1);
  });

  it("stop membersihkan state, timer, dan mengabaikan event lama", () => {
    const { result } = renderSpeech();
    startWithoutBoundary(result);
    act(() => result.current.stop());
    expect(result.current.status).toBe("idle");
    expect(result.current.activeCardIndex).toBeNull();
    expect(result.current.activeTokenIndex).toBeNull();
    expect(result.current.mode).toBe("boundary");
    expect(vi.getTimerCount()).toBe(0);

    act(() => utterances[0].onboundary?.({ charIndex: 5 }));
    expect(result.current.activeTokenIndex).toBeNull();
  });

  it.each([0.75, 1, 1.5])("menghentikan playback sebelum menerapkan rate %s", (nextRate) => {
    const { result } = renderSpeech();
    play(result);
    const cancelCalls = cancelMock.mock.calls.length;

    act(() => result.current.setRate(nextRate));
    expect(onRateChange).toHaveBeenCalledWith(nextRate);
    expect(cancelMock).toHaveBeenCalledTimes(cancelCalls + 1);
    expect(result.current.status).toBe("idle");
    expect(result.current.activeTokenIndex).toBeNull();
  });

  it("onEnd dan perubahan rate membersihkan highlight serta playback", () => {
    const { result } = renderSpeech();
    play(result);
    act(() => utterances[0].onstart?.());
    act(() => utterances[0].onboundary?.({ charIndex: 5 }));
    expect(result.current.activeTokenIndex).toBe(1);
    act(() => utterances[0].onend?.());
    expect(result.current.status).toBe("idle");
    expect(result.current.activeTokenIndex).toBeNull();
    expect(vi.getTimerCount()).toBe(0);

    act(() => {
      result.current.play();
      utterances[1].onstart?.();
      result.current.setRate(1.5);
    });
    expect(onRateChange).toHaveBeenCalledWith(1.5);
    expect(result.current.status).toBe("idle");
    expect(result.current.activeTokenIndex).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
