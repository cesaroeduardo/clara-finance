"use client";

import { useState } from "react";
import {
  bankMonogram,
  contrastInk,
  matchBankBrand,
} from "@/lib/bank-brands";

export function InstitutionLogo({
  institution,
  hints = [],
  imageUrl,
  size = 38,
  className = "",
  label,
}: {
  institution: string;
  hints?: Array<string | null | undefined>;
  imageUrl?: string | null;
  size?: number;
  className?: string;
  label?: string;
}) {
  const brand = matchBankBrand(institution, ...hints);
  const local = brand?.logo ?? null;
  const [failedLocal, setFailedLocal] = useState(false);
  const [failedRemote, setFailedRemote] = useState(false);
  const src =
    local && !failedLocal ? local : imageUrl && !failedRemote ? imageUrl : null;
  const monogram = bankMonogram(label || brand?.name || institution);
  const background = brand?.color || "var(--muted)";
  const ink = brand ? contrastInk(brand.color) : "var(--foreground)";

  if (!src) {
    return (
      <span
        className={`institution-logo institution-monogram ${className}`.trim()}
        style={{
          width: size,
          height: size,
          background,
          color: ink,
          fontSize: Math.max(10, Math.round(size * 0.34)),
        }}
        aria-hidden="true"
      >
        {monogram}
      </span>
    );
  }

  return (
    // Arquivo local do registro de marcas. Sem CDN em tempo de execução.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={`institution-logo ${className}`.trim()}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => {
        if (src === local) setFailedLocal(true);
        else setFailedRemote(true);
      }}
    />
  );
}
