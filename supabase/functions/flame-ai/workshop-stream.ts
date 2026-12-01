import type {} from "../_shared/ai-gateway/models.d.ts";
import { streamChatCompletion, type GeminiChatMessage } from "npm:@lovable.dev/ai-gateway@0.1.19";
import { WORKSHOP_PROMPT } from "./workshop-prompt.ts";

export async function streamWorkshop(messages: Array<{ role: string; content: string }>, lang: string, headers: Record<string, string>) {
  const history: GeminiChatMessage[] = messages.filter(message => message.role !== "system").map(message => message.role === "assistant"
    ? { role: "assistant", content: message.content }
    : { role: "user", content: message.content });
  const stream = await streamChatCompletion({
    model: "google/gemini-3-flash-preview",
    messages: [{ role: "system", content: WORKSHOP_PROMPT + `\nSelected app language: ${lang}.` }, ...history],
    response_format: { type: "json_object" },
    max_tokens: 24000,
  });
  return stream.toResponse({ headers: { ...headers, "Content-Type": "text/event-stream" } });
}