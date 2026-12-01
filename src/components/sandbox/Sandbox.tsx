"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import ExportControls from "@/components/controls/ExportControls";
import ManualSettings from "@/components/controls/ManualSettings";
import ProfilePresets from "@/components/controls/ProfilePresets";
import CognitiveLoadMeter from "@/components/meter/CognitiveLoadMeter";
import PrintLayout from "@/components/print/PrintLayout";
import { PROFILE_INFO } from "@/lib/profiles";
import CardReader from "@/components/reader/CardReader";
import ClozeQuiz from "@/components/reader/ClozeQuiz";
import ReaderView from "@/components/reader/ReaderView";
import ReadingRuler from "@/components/reader/ReadingRuler";
import BeforeAfterToggle from "./BeforeAfterToggle";
import InputPanel from "./InputPanel";
import { SAMPLES } from "@/data/samples";
import { useModule } from "@/hooks/useModule";
import { usePreferences } from "@/hooks/usePreferences";

export default function Sandbox() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [source, setSource] = useState({
    text: SAMPLES[0].content,
    title: SAMPLES[0].title,
    sampleId: SAMPLES[0].id as string | null,
  });
  const [mode, setMode] = useState<"full" | "card">("full");
  const [focusMode, setFocusMode] = useState(false);
  const [lineHeight, setLineHeight] = useState(28.8);
  const readingAreaRef = useRef<HTMLDivElement>(null);
  const focusButtonRef = useRef<HTMLButtonElement>(null);
  const returnButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSettingsRef = useRef<HTMLDivElement>(null);
  const desktopSettingsRef = useRef<HTMLDivElement>(null);
  const [settingsTarget, setSettingsTarget] = useState<HTMLDivElement | null>(null);
  const learningModule = useModule(source.text, source.title);
  const {
    preferences,
    isCustom,
    applyProfile,
    updatePreference,
    resetProfile,
  } = usePreferences();

  useEffect(() => {
    if (focusMode) returnButtonRef.current?.focus();
    else focusButtonRef.current?.focus();
  }, [focusMode]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      setSettingsTarget(desktopSettingsRef.current);
      return;
    }
    const media = window.matchMedia("(min-width: 768px)");
    const updateTarget = () => {
      setSettingsTarget(media.matches ? desktopSettingsRef.current : mobileSettingsRef.current);
    };
    updateTarget();
    media.addEventListener("change", updateTarget);
    return () => media.removeEventListener("change", updateTarget);
  }, [focusMode]);

  useEffect(() => {
    if (!preferences.rulerEnabled || !learningModule) return;
    const area = readingAreaRef.current;
    if (!area) return;
    const updateLineHeight = () => {
      const value = Number.parseFloat(window.getComputedStyle(area).lineHeight);
      if (Number.isFinite(value) && value > 0) setLineHeight(value);
    };
    updateLineHeight();
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateLineHeight)
        : null;
    observer?.observe(area);
    return () => observer?.disconnect();
  }, [mode, learningModule, preferences]);

  function selectSample(id: string) {
    const sample = SAMPLES.find((item) => item.id === id);
    if (!sample) return;
    setSource({
      text: sample.content,
      title: sample.title,
      sampleId: sample.id,
    });
    setFocusMode(false);
  }

  function applyText(text: string, title: string) {
    setSource({ text, title, sampleId: null });
    setFocusMode(false);
  }

  const reading = learningModule ? (
    mode === "card" ? (
      <CardReader
        key={learningModule.id}
        module={learningModule}
        rate={preferences.ttsRate}
        onRateChange={(rate) => updatePreference({ ttsRate: rate })}
      />
    ) : (
      <ReaderView
        module={learningModule}
        rate={preferences.ttsRate}
        onRateChange={(rate) => updatePreference({ ttsRate: rate })}
      />
    )
  ) : null;

  return (
    <>
      <div className="app-screen min-h-full bg-[var(--ba-bg)] text-[var(--ba-fg)]">
        {!focusMode && (
          <header className="border-b border-[var(--ba-border)] bg-[var(--ba-surface)]">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8 md:py-4">
              <div className="flex min-w-0 items-center gap-3">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 40 40"
                  className="size-10 shrink-0 text-[var(--ba-accent)]"
                >
                  <rect width="40" height="40" rx="10" fill="currentColor" />
                  <path
                    d="M11 10h9a5 5 0 0 1 0 10H11zm0 10h11a5 5 0 0 1 0 10H11z"
                    fill="none"
                    stroke="var(--ba-on-accent)"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M28 10v20"
                    stroke="var(--ba-on-accent)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
                <div>
                  <p className="text-xs font-bold tracking-wide text-[var(--ba-accent)] sm:text-sm">
                    Pendamping belajar adaptif
                  </p>
                  <h1 className="text-2xl font-extrabold md:text-3xl">
                    BinarAksara
                  </h1>
                  <p className="text-sm text-[var(--ba-muted)] md:text-base">
                    Satu materi, banyak cara membaca.
                  </p>
                </div>
              </div>
              <Link
                href="/tentang"
                className="inline-flex min-h-11 shrink-0 items-center font-semibold text-[var(--ba-accent)] underline underline-offset-4"
              >
                Tentang
              </Link>
            </div>
          </header>
        )}

        {!focusMode && (
          <div className="mx-auto w-full max-w-6xl px-4 pt-6 md:px-8">
            <ProfilePresets
              activeProfile={preferences.activeProfile}
              isCustom={isCustom}
              onSelect={applyProfile}
            />
          </div>
        )}

        <div
          className={`${focusMode ? "max-w-4xl" : "max-w-6xl md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-8"} mx-auto grid w-full gap-6 px-4 py-6 md:grid md:items-start md:px-8`}
        >
          <section
            aria-label="Pratinjau baca"
            className={`order-1 min-w-0 ${focusMode ? "" : "md:col-start-2 md:row-start-1"}`}
          >
            {!focusMode && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Pratinjau baca</h2>
                <button
                  type="button"
                  aria-expanded={settingsOpen}
                  aria-controls="pengaturan-tampilan"
                  onClick={() => setSettingsOpen((open) => !open)}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-lg border-2 border-[var(--ba-border-ui)] bg-[var(--ba-surface)] px-3 py-2 text-left text-sm font-bold"
                >
                  Sesuaikan tampilan
                  <span aria-hidden="true" className="text-xl leading-none">
                    {settingsOpen ? "−" : "+"}
                  </span>
                </button>
              </div>
            )}
            {!focusMode && <div ref={mobileSettingsRef} className="mb-6 empty:mb-0" />}
            {learningModule ? (
              <>
                <div className="mb-3 flex flex-wrap items-end gap-3">
                  {!focusMode && (
                    <fieldset>
                      <legend className="mb-1 font-semibold">
                        Mode tampilan
                      </legend>
                      <div className="flex gap-3">
                        {(["full", "card"] as const).map((value) => (
                          <label
                            key={value}
                            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 border-[var(--ba-border-ui)] px-4 py-2"
                          >
                            <input
                              type="radio"
                              name="reading-mode"
                              checked={mode === value}
                              onChange={() => {
                                setMode(value);
                                if (value === "full") setFocusMode(false);
                              }}
                              className="size-5 accent-[var(--ba-accent)]"
                            />
                            {value === "full" ? "Teks utuh" : "Kartu"}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {focusMode ? (
                    <button
                      ref={returnButtonRef}
                      type="button"
                      onClick={() => setFocusMode(false)}
                      className="min-h-11 rounded-lg border-2 border-[var(--ba-border-ui)] px-4 py-2 font-bold"
                    >
                      Kembali ke tampilan lengkap
                    </button>
                  ) : mode === "card" ? (
                    <button
                      ref={focusButtonRef}
                      type="button"
                      onClick={() => setFocusMode(true)}
                      aria-pressed={focusMode}
                      className="min-h-11 rounded-lg border-2 border-[var(--ba-border-ui)] bg-[var(--ba-surface)] px-4 py-2 font-bold text-[var(--ba-fg)]"
                    >
                      Mode fokus
                    </button>
                  ) : null}
                </div>

                <div ref={readingAreaRef} className="ba-reader max-w-none">
                  {mode === "full" ? (
                    <BeforeAfterToggle
                      module={learningModule}
                      rate={preferences.ttsRate}
                      onRateChange={(rate) =>
                        updatePreference({ ttsRate: rate })
                      }
                      rulerEnabled={preferences.rulerEnabled}
                      lineHeight={lineHeight}
                    />
                  ) : preferences.rulerEnabled ? (
                    <ReadingRuler lineHeight={lineHeight}>
                      {reading}
                    </ReadingRuler>
                  ) : (
                    reading
                  )}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-[var(--ba-border)] bg-[var(--ba-surface)] p-6">
                <h2 className="text-xl font-bold">Belum ada modul</h2>
                <p className="mt-2 text-[var(--ba-muted)]">
                  Pilih materi contoh atau tempel teks sendiri untuk mulai
                  membaca.
                </p>
              </div>
            )}
            <CognitiveLoadMeter load={learningModule?.load ?? null} />
            {!focusMode && learningModule && (
              <ClozeQuiz key={learningModule.id} module={learningModule} />
            )}
            {!focusMode && learningModule && <ExportControls />}
          </section>

          {!focusMode && (
            <div className="order-2 grid min-w-0 content-start gap-6 md:col-start-1 md:row-start-1">
              <div ref={desktopSettingsRef} className="empty:hidden" />
              <InputPanel
                activeSampleId={source.sampleId}
                onSelectSample={selectSample}
                onApply={applyText}
              />
            </div>
          )}
        </div>
        {settingsOpen && !focusMode && settingsTarget && createPortal(
          <div
            id="pengaturan-tampilan"
            className="rounded-2xl border border-[var(--ba-border)] bg-[var(--ba-surface)] p-5"
          >
            <ManualSettings
              preferences={preferences}
              onChange={updatePreference}
              onReset={resetProfile}
            />
          </div>,
          settingsTarget,
        )}
      </div>
      {learningModule && (
        <PrintLayout
          module={learningModule}
          title={source.title}
          profileLabel={PROFILE_INFO[preferences.activeProfile].label}
        />
      )}
    </>
  );
}
