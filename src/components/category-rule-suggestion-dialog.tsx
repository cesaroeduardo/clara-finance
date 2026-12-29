"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  categoryRuleSuggestionText,
  type CategoryRuleSuggestion,
} from "@/lib/category-rule-suggestion";

export function CategoryRuleSuggestionDialog({
  suggestion,
  onConfirm,
  onDecline,
}: {
  suggestion: CategoryRuleSuggestion;
  onConfirm: () => Promise<void>;
  onDecline: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const text = categoryRuleSuggestionText(suggestion);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onDecline();
      }}
    >
      <DialogContent
        role="alertdialog"
        className="finance-dialog sm:max-w-[440px] p-7"
        showCloseButton={false}
      >
        <DialogHeader>
          <DialogTitle>Criar regra de categoria</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="form-actions">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            autoFocus
            onClick={onDecline}
          >
            Não
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setError("");
              void onConfirm()
                .catch((err) => {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Não foi possível criar a regra.",
                  );
                })
                .finally(() => setBusy(false));
            }}
          >
            Sim
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
