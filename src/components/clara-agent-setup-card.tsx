"use client";

import { Button } from "@/components/ui/button";
import type { ClaraSetupCard } from "@/lib/clara-agent-setup";
import { cn } from "@/lib/utils";

type ClaraAgentSetupCardProps = {
  card: ClaraSetupCard;
  compact?: boolean;
  className?: string;
  onOpenSettings?: () => void;
};

export function ClaraAgentSetupCard({
  card,
  compact = false,
  className,
  onOpenSettings,
}: ClaraAgentSetupCardProps) {
  return (
    <div
      className={cn(
        "clara-agent-setup-card",
        compact && "is-compact",
        className,
      )}
    >
      <p className="clara-agent-setup-title">{card.title}</p>
      <ol className="clara-agent-setup-list">
        {card.steps.map((step) => (
          <li key={step.id} className="clara-agent-setup-item">
            <p className="clara-agent-setup-label">{step.title}</p>
            <p className="clara-agent-setup-detail">{step.detail}</p>
          </li>
        ))}
      </ol>
      <Button
        type="button"
        variant="secondary"
        size="xs"
        className="clara-agent-setup-action"
        onClick={() => onOpenSettings?.()}
      >
        {card.actionLabel}
      </Button>
    </div>
  );
}
