"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ClaraAgentAuthorizeBarProps = {
  compact?: boolean;
  disabled?: boolean;
  onAuthorize: () => void;
  onDecline: () => void;
};

export function ClaraAgentAuthorizeBar({
  compact = false,
  disabled = false,
  onAuthorize,
  onDecline,
}: ClaraAgentAuthorizeBarProps) {
  return (
    <div
      className={cn("clara-agent-authorize", compact && "is-compact")}
      role="group"
      aria-label="Autorização"
    >
      <Button
        type="button"
        variant="primary"
        size="xs"
        disabled={disabled}
        onClick={onAuthorize}
      >
        Autorizar
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="xs"
        disabled={disabled}
        onClick={onDecline}
      >
        Agora não
      </Button>
    </div>
  );
}
