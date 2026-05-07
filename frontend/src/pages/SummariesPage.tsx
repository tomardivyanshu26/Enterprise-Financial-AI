import { useState } from "react";
import toast from "react-hot-toast";
import { FileSearch } from "lucide-react";
import { api } from "../services/api";
import { Citation } from "../services/types";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";

const summaryTypes = [
  { key: "executive", label: "Executive Summary" },
  { key: "risk", label: "Risk Factors" },
  { key: "revenue", label: "Revenue Insights" },
  { key: "kpi", label: "KPI Extraction" },
];

export function SummariesPage() {
  const [active, setActive] = useState("executive");
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<Citation[]>([]);
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const { data } = await api.post<{ answer: string; citations: Citation[] }>("/chat/summary", { summary_type: active });
      setAnswer(data.answer);
      setCitations(data.citations);
    } catch {
      toast.error("Summary failed. Upload and process PDFs first.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Financial Summaries</h1>
        <p className="text-muted-foreground">Generate structured summaries across your uploaded filings.</p>
      </div>
      <Card className="p-5">
        <div className="flex flex-wrap gap-2">
          {summaryTypes.map((type) => (
            <Button key={type.key} variant={active === type.key ? "primary" : "secondary"} onClick={() => setActive(type.key)}>
              {type.label}
            </Button>
          ))}
          <Button className="ml-auto" onClick={generate} disabled={loading}>
            <FileSearch size={16} />
            {loading ? "Generating..." : "Generate"}
          </Button>
        </div>
      </Card>
      <Card className="min-h-96 p-6">
        <div className="whitespace-pre-wrap text-sm leading-7">{answer || "Select a summary mode and generate analysis from processed reports."}</div>
        {!!citations.length && (
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {citations.map((citation, index) => (
              <div key={index} className="rounded-md border border-border bg-muted p-3 text-xs">
                <div className="font-medium">{citation.document_name} {citation.page ? `page ${citation.page}` : ""}</div>
                <div className="mt-1 text-muted-foreground">{citation.excerpt}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
