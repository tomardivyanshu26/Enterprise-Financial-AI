import { FormEvent, useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { api } from "../../services/api";
import { ChatMessage, Citation } from "../../services/types";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get<ChatMessage[]>("/chat/history").then(({ data }) => setMessages(data)).catch(() => undefined);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;
    const userMessage: ChatMessage = { role: "user", content: question };
    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    setLoading(true);
    try {
      const { data } = await api.post<{ answer: string; citations: Citation[] }>("/chat/ask", { question });
      setMessages((current) => [...current, { role: "assistant", content: data.answer, citations: data.citations }]);
    } catch {
      toast.error("AI answer failed. Check that processed PDFs and Groq config are available.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex h-[calc(100vh-9rem)] flex-col overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center gap-2 font-semibold">
          <Sparkles size={18} className="text-primary" />
          Financial AI Analyst
        </div>
        <div className="text-sm text-muted-foreground">Ask across all processed reports with citation-backed answers.</div>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((message, index) => (
          <motion.div
            key={`${message.role}-${index}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={message.role === "user" ? "ml-auto max-w-2xl" : "mr-auto max-w-3xl"}
          >
            <div className={message.role === "user" ? "rounded-lg bg-primary p-4 text-primary-foreground" : "rounded-lg bg-muted p-4"}>
              <div className="whitespace-pre-wrap text-sm leading-6">{message.content}</div>
            </div>
            {!!message.citations?.length && (
              <div className="mt-2 grid gap-2">
                {message.citations.slice(0, 3).map((citation, citationIndex) => (
                  <div key={citationIndex} className="rounded-md border border-border bg-card p-3 text-xs text-muted-foreground">
                    <div className="font-medium text-foreground">
                      [{citationIndex + 1}] {citation.document_name} {citation.page ? `• page ${citation.page}` : ""}
                    </div>
                    <div className="mt-1 line-clamp-2">{citation.excerpt}</div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ))}
        {loading && <div className="w-48 animate-pulse rounded-lg bg-muted p-4 text-sm text-muted-foreground">Analyzing filings...</div>}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="flex gap-3 border-t border-border p-4">
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          placeholder="Ask about revenue drivers, risk factors, guidance, margins..."
        />
        <Button disabled={loading}>
          <Send size={16} />
          Ask
        </Button>
      </form>
    </Card>
  );
}
