import { useEffect, useState } from "react";
import { Activity, Database, FileCheck2, MessageSquare } from "lucide-react";
import { api } from "../services/api";
import { DashboardStats } from "../services/types";
import { Card } from "../components/ui/card";

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    api.get<DashboardStats>("/dashboard/stats").then(({ data }) => setStats(data));
  }, []);

  const tiles = [
    { label: "Documents", value: stats?.documents ?? 0, icon: Database },
    { label: "Processed", value: stats?.processed_documents ?? 0, icon: FileCheck2 },
    { label: "Questions", value: stats?.questions_asked ?? 0, icon: MessageSquare },
    { label: "Indexed chunks", value: stats?.total_chunks ?? 0, icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Command Center</h1>
        <p className="text-muted-foreground">Monitor ingestion, retrieval coverage, and AI activity across your financial document workspace.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {tiles.map((tile) => (
          <Card key={tile.label} className="p-5">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">{tile.label}</div>
              <tile.icon size={18} className="text-primary" />
            </div>
            <div className="mt-4 text-3xl font-semibold">{tile.value}</div>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-6">
          <div className="font-semibold">AI Activity Overview</div>
          <div className="mt-5 h-64 rounded-md border border-border bg-muted p-5">
            <div className="grid h-full grid-cols-12 items-end gap-2">
              {Array.from({ length: 12 }).map((_, index) => (
                <div key={index} className="rounded-t bg-primary/80" style={{ height: `${24 + ((index * 17) % 70)}%` }} />
              ))}
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="font-semibold">Retrieval Posture</div>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between border-b border-border pb-3"><span>Embedding model</span><span>all-MiniLM-L6-v2</span></div>
            <div className="flex justify-between border-b border-border pb-3"><span>Vector store</span><span>FAISS</span></div>
            <div className="flex justify-between border-b border-border pb-3"><span>LLM provider</span><span>Groq</span></div>
            <div className="flex justify-between"><span>Answer mode</span><span>Citation grounded</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
