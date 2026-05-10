"use client";

import { useEffect, useRef } from "react";
import { useDemoStore, DEMO_STEPS, injectDemoItem } from "../../lib/demo-store";
import clsx from "clsx";

export function DemoController() {
  const {
    currentStep,
    isPlaying,
    isActive,
    elapsedMs,
    start,
    pause,
    resume,
    restart,
    nextStep,
    prevStep,
    setElapsed,
    stop,
  } = useDemoStore();

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const injectedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!isActive) {
      start();
    }
  }, []);

  // Auto-advance timer
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (!isPlaying) return;

    const startTime = Date.now() - elapsedMs;
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setElapsed(elapsed);

      const step = DEMO_STEPS[currentStep];
      if (!step) return;

      // Inject mock data 2s into the step
      if (elapsed > 2000 && !injectedRef.current.has(currentStep)) {
        injectedRef.current.add(currentStep);
        injectDemoItem(currentStep);
      }

      if (elapsed >= step.durationMs) {
        if (currentStep < DEMO_STEPS.length - 1) {
          nextStep();
        } else {
          pause();
        }
      }
    }, 100);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, currentStep]);

  const step = DEMO_STEPS[currentStep];
  if (!step) return null;

  const progress = Math.min((elapsedMs / step.durationMs) * 100, 100);
  const totalDuration = DEMO_STEPS.reduce((s, st) => s + st.durationMs, 0);
  const completedMs =
    DEMO_STEPS.slice(0, currentStep).reduce((s, st) => s + st.durationMs, 0) +
    elapsedMs;
  const totalProgress = Math.min((completedMs / totalDuration) * 100, 100);

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 bg-bg-panel/95 backdrop-blur border border-border-subtle rounded-sm shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border-subtle bg-bg-elevated/80">
        <span className="text-[10px] text-accent-cyan tracking-widest">
          DEMO MODE
        </span>
        <span className="text-[10px] text-text-secondary">
          {Math.ceil((totalDuration - completedMs) / 1000)}s left
        </span>
      </div>

      {/* Current step info */}
      <div className="px-3 py-2">
        <div className="text-xs text-text-primary font-bold mb-0.5">
          Step {step.id + 1}/{DEMO_STEPS.length}: {step.title}
        </div>
        <div className="text-[10px] text-text-secondary leading-tight">
          {step.subtitle}
        </div>

        {/* Step progress bar */}
        <div className="mt-2 h-1 bg-bg-elevated rounded-full overflow-hidden">
          <div
            className={clsx(
              "h-full rounded-full transition-all duration-200",
              step.highlight === "honest"
                ? "bg-accent-green"
                : step.highlight === "liar"
                  ? "bg-accent-red"
                  : step.highlight === "reputation"
                    ? "bg-accent-violet"
                    : "bg-accent-cyan"
            )}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Total progress */}
        <div className="mt-1 h-0.5 bg-bg-elevated rounded-full overflow-hidden">
          <div
            className="h-full bg-accent-cyan/50 rounded-full transition-all duration-200"
            style={{ width: `${totalProgress}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t border-border-subtle">
        <div className="flex items-center gap-1">
          <button
            onClick={prevStep}
            disabled={currentStep === 0}
            className="text-[10px] px-2 py-0.5 rounded bg-bg-elevated text-text-secondary hover:text-text-primary disabled:opacity-30 transition-colors"
          >
            PREV
          </button>
          <button
            onClick={isPlaying ? pause : resume}
            className={clsx(
              "text-[10px] px-2 py-0.5 rounded font-bold transition-colors",
              isPlaying
                ? "bg-accent-amber/20 text-accent-amber"
                : "bg-accent-green/20 text-accent-green"
            )}
          >
            {isPlaying ? "PAUSE" : "PLAY"}
          </button>
          <button
            onClick={nextStep}
            disabled={currentStep >= DEMO_STEPS.length - 1}
            className="text-[10px] px-2 py-0.5 rounded bg-bg-elevated text-text-secondary hover:text-text-primary disabled:opacity-30 transition-colors"
          >
            NEXT
          </button>
        </div>
        <button
          onClick={() => {
            injectedRef.current.clear();
            restart();
          }}
          className="text-[10px] px-2 py-0.5 rounded bg-bg-elevated text-accent-cyan hover:bg-accent-cyan/20 transition-colors"
        >
          RESTART
        </button>
      </div>
    </div>
  );
}
