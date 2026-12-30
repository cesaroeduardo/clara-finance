import { NextRequest, NextResponse } from "next/server";
import {
  buildChatPrompt,
  detectProviders,
  isAiProviderId,
  runProviderChat,
} from "@/lib/ai-cli";
import { readAiSelection } from "@/lib/ai-settings";
import {
  apiError,
  AppError,
  assertPublicPreviewSafe,
  guardWrite,
  modeOf,
} from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  try {
    const mode = modeOf(request);
    guardWrite(request);
    assertPublicPreviewSafe();
    const body = (await request.json()) as {
      message?: unknown;
      history?: unknown;
    };
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) throw new AppError("Escreva uma mensagem.");
    const selected = readAiSelection();
    if (selected === "mock" || !isAiProviderId(selected))
      throw new AppError("Nenhuma CLI de plano está selecionada.", 409);
    const providers = await detectProviders();
    const current = providers.find((row) => row.id === selected);
    if (!current?.installed)
      throw new AppError("A CLI escolhida não está instalada.", 409);
    if (current.loginKnown && !current.loggedIn)
      throw new AppError("A CLI escolhida não está logada.", 409);
    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (row): row is { role: string; text: string } =>
              Boolean(row) &&
              typeof row === "object" &&
              typeof (row as { role?: unknown }).role === "string" &&
              typeof (row as { text?: unknown }).text === "string",
          )
          .slice(-8)
      : [];
    const prompt = buildChatPrompt({ message, mode, history });
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: unknown) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        };
        try {
          const reply = await runProviderChat({
            provider: selected,
            prompt,
            onText(chunk) {
              send({ type: "text", text: chunk });
            },
          });
          send({ type: "done", text: reply });
        } catch (error) {
          send({
            type: "error",
            text:
              error instanceof Error
                ? error.message
                : "Não foi possível falar com a CLI.",
          });
        } finally {
          controller.close();
        }
      },
    });
    return new NextResponse(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
