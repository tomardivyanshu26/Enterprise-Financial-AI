import { CheckCircle2, Clock, FileText, XCircle } from "lucide-react";
import { DocumentItem } from "../../services/types";
import { Card } from "../ui/card";

const statusIcons = {
  queued: Clock,
  processing: Clock,
  processed: CheckCircle2,
  failed: XCircle,
};

export function DocumentTable({ documents }: { documents: DocumentItem[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4 font-semibold">Document Library</div>
      <div className="divide-y divide-border">
        {documents.map((document) => {
          const Icon = statusIcons[document.status];
          return (
            <div key={document.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1fr_140px_120px] md:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="shrink-0 text-primary" size={20} />
                <div className="min-w-0">
                  <div className="truncate font-medium">{document.original_filename}</div>
                  <div className="text-sm text-muted-foreground">
                    {document.page_count} pages • {document.chunk_count} chunks
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm capitalize">
                <Icon size={16} className={document.status === "processed" ? "text-accent" : "text-muted-foreground"} />
                {document.status}
              </div>
              <div className="text-sm text-muted-foreground">{new Date(document.created_at).toLocaleDateString()}</div>
            </div>
          );
        })}
        {!documents.length && <div className="px-5 py-8 text-sm text-muted-foreground">No reports uploaded yet.</div>}
      </div>
    </Card>
  );
}
