"use client";

import * as React from "react";
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  Leaf,
  RotateCcw,
} from "lucide-react";
import { cn } from "cn";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'm EcoCycle AI. Ask me how to sort recyclables, which category fits your items, how doorstep pickup works, or practical waste-reduction tips.",
};

const QUICK_PROMPTS = [
  "How does EcoCycle pickup work?",
  "How should I prepare plastic bottles?",
  "Where do old chargers go?",
];

export function AiChatbotWidget() {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    WELCOME_MESSAGE,
  ]);
  const [input, setInput] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const scrollEndRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, isSending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setError(null);
    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const apiMessages = nextMessages
        .slice(1) // omit static greeting to keep conversation focused
        .slice(-16)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await apiFetch<{ reply: string }>("/ai/chat", {
        method: "POST",
        requireAuth: false,
        body: JSON.stringify({ messages: apiMessages }),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.data?.reply ?? "Sorry, I didn't receive a reply.",
        },
      ]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not reach EcoCycle AI. Please try again."
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    setInput("");
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {open && (
        <div
          role="dialog"
          aria-label="EcoCycle AI Waste Assistant"
          className="mb-3 flex h-[480px] max-h-[calc(100vh-6rem)] w-[min(calc(100vw-2rem),360px)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-border bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary-foreground/15">
                <Leaf className="size-4" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-semibold">EcoCycle AI</p>
                <p className="text-[11px] opacity-85">Recycling Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Clear conversation"
                className="rounded-md p-1.5 opacity-80 transition-opacity hover:bg-primary-foreground/15 hover:opacity-100"
              >
                <RotateCcw className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="rounded-md p-1.5 opacity-80 transition-opacity hover:bg-primary-foreground/15 hover:opacity-100"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={cn(
                  "flex",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                    msg.role === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm bg-muted text-foreground"
                  )}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {messages.length === 1 && !isSending && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-full border border-border bg-background px-2.5 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {isSending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-muted px-3.5 py-2.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                  Thinking...
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border bg-background p-2.5"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about recycling or pickups..."
              disabled={isSending}
              className="h-9 flex-1 text-sm"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
            >
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      )}

      <Button
        size="lg"
        onClick={() => setOpen((prev) => !prev)}
        className="ml-auto flex h-12 items-center gap-2 rounded-full px-4 shadow-lg"
        aria-label="Toggle EcoCycle AI Assistant"
      >
        {open ? (
          <X className="size-5" />
        ) : (
          <>
            <MessageCircle className="size-5" />
            <span className="hidden text-sm font-medium sm:inline">
              EcoCycle AI
            </span>
          </>
        )}
      </Button>
    </div>
  );
}
