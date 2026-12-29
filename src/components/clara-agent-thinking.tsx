"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export const CLARA_THINKING_STATES = [
  "Entendendo o pedido…",
  "Consultando os dados…",
  "Preparando a resposta…",
] as const;

type ClaraAgentThinkingProps = {
  className?: string;
  compact?: boolean;
  states?: readonly string[];
  active?: boolean;
};

function readMs(el: Element, name: string, fallback: number) {
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  if (!raw) return fallback;
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  if (raw.endsWith("ms")) return n;
  if (raw.endsWith("s")) return n * 1000;
  return n;
}

export function claraAgentWaitingForReply(
  pending: boolean,
  messages: readonly { role: string; text?: string; card?: unknown }[],
) {
  if (!pending) return false;
  const last = messages[messages.length - 1];
  return !(last?.role === "assistant" && (last.text || last.card));
}

/**
 * Status line da IA: shimmer + troca de estados, no mesmo ciclo do agente
 * do prisma-platform. Os spans de texto ficam no effect para não conflitar
 * com o React.
 */
export function ClaraAgentThinking({
  className,
  compact = false,
  states = CLARA_THINKING_STATES,
  active = true,
}: ClaraAgentThinkingProps) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const longest = states.reduce(
    (a, b) => (b.length > a.length ? b : a),
    states[0] ?? "",
  );

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !active || states.length === 0) return;

    let cancelled = false;
    let holdTimer = 0;
    let gapTimer = 0;
    let removeTimer = 0;
    let index = 0;

    const makeLine = (label: string, extraClass = "") => {
      const el = document.createElement("span");
      el.className = `t-think-text${extraClass ? ` ${extraClass}` : ""}`;
      el.textContent = label;
      el.setAttribute("data-text", label);
      return el;
    };

    let live = makeLine(states[0]);
    box.appendChild(live);

    const clearLines = () => {
      box.querySelectorAll(".t-think-text").forEach((n) => n.remove());
    };

    const cycle = () => {
      if (cancelled || states.length < 2) return;
      holdTimer = window.setTimeout(() => {
        if (cancelled) return;
        const swap = readMs(box, "--think-swap", 150);
        const gap = readMs(box, "--think-gap", 50);
        const leaving = live;

        index = (index + 1) % states.length;
        const nextLabel = states[index];

        leaving.classList.add("is-exit");

        const next = makeLine(nextLabel, "is-enter-start");
        box.appendChild(next);
        live = next;

        const release = () => {
          if (cancelled) return;
          void next.offsetWidth;
          next.classList.remove("is-enter-start");
        };
        if (gap > 0) gapTimer = window.setTimeout(release, gap);
        else release();

        removeTimer = window.setTimeout(() => {
          if (!cancelled) leaving.remove();
          cycle();
        }, swap + gap);
      }, readMs(box, "--think-hold", 2000));
    };

    cycle();

    return () => {
      cancelled = true;
      window.clearTimeout(holdTimer);
      window.clearTimeout(gapTimer);
      window.clearTimeout(removeTimer);
      clearLines();
    };
  }, [active, states]);

  return (
    <span
      ref={boxRef}
      className={cn(
        "t-think clara-agent-thinking",
        compact && "is-compact",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <span className="t-think-sizer" aria-hidden="true">
        {longest}
      </span>
    </span>
  );
}
