"use client";

import type { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FinanceSurface } from "@/components/ui/finance-surface";
import { ShellHeader } from "@/components/ui/surface";
import { cn } from "@/lib/utils";

export function SettingsShortcut({
  icon,
  title,
  actionLabel,
  onOpen,
  className,
}: {
  icon: Icon;
  title: string;
  actionLabel: string;
  onOpen: () => void;
  className?: string;
}) {
  return (
    <FinanceSurface
      className={cn("finance-card setup-shortcut", className)}
      header={
        <ShellHeader
          as="h2"
          icon={icon}
          title={title}
          aside={
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onOpen}
            >
              {actionLabel}
            </Button>
          }
        />
      }
    />
  );
}
