"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldSelect } from "@/components/ui/field-select";
import { Label } from "@/components/ui/label";
import {
  categoryRuleSuggestionCount,
  categoryRuleSuggestionText,
  type CategoryRuleOperator,
  type CategoryRuleSuggestion,
} from "@/lib/category-rule-suggestion";

export function CategoryRuleSuggestionDialog({
  suggestion,
  onConfirm,
  onDecline,
}: {
  suggestion: CategoryRuleSuggestion;
  onConfirm: (operator: CategoryRuleOperator) => Promise<void>;
  onDecline: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [operator, setOperator] = useState<CategoryRuleOperator>(
    suggestion.operator,
  );
  const declineRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    declineRef.current?.focus();
  }, []);
  const similarCount = categoryRuleSuggestionCount(suggestion, operator);
  const text = categoryRuleSuggestionText({
    ...suggestion,
    similarCount,
  });
  const transfer = suggestion.action === "internal_transfer";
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
        initialFocus="#rule-suggestion-decline"
      >
        <DialogHeader>
          <DialogTitle>
            {transfer ? "Criar regra de transferência" : "Criar regra de categoria"}
          </DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <div className="form-field">
          <Label htmlFor="rule-suggestion-operator">Condição</Label>
          <FieldSelect
            id="rule-suggestion-operator"
            value={operator}
            onValueChange={(value) =>
              setOperator(value === "equals" ? "equals" : "contains")
            }
            options={[
              { value: "contains", label: "Descrição contém" },
              { value: "equals", label: "Descrição é igual a" },
            ]}
          />
        </div>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="form-actions">
          <Button
            id="rule-suggestion-decline"
            type="button"
            variant="outline"
            ref={declineRef}
            disabled={busy}
            onClick={onDecline}
          >
            Não
          </Button>
          <Button
            type="button"
            disabled={busy || similarCount === 0}
            onClick={() => {
              setBusy(true);
              setError("");
              void onConfirm(operator)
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
