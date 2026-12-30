import { NextRequest, NextResponse } from "next/server";
import { detectProviders, isAiSelection } from "@/lib/ai-cli";
import { readAiSelection, writeAiSelection } from "@/lib/ai-settings";
import {
  apiError,
  AppError,
  guardWrite,
  isPublicPreview,
  modeOf,
} from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    modeOf(request);
    const providers = await detectProviders();
    return NextResponse.json(
      {
        selected: readAiSelection(),
        apiKeyOption: false,
        providers,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    modeOf(request);
    guardWrite(request);
    if (isPublicPreview())
      throw new AppError("O preview público não grava a CLI.", 403);
    const body = (await request.json()) as { selected?: unknown };
    if (typeof body.selected !== "string" || !isAiSelection(body.selected))
      throw new AppError("Provedor inválido.");
    const selected = writeAiSelection(body.selected);
    return NextResponse.json({ selected });
  } catch (error) {
    return apiError(error);
  }
}
