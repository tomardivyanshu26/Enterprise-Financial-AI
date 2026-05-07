import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import { DocumentItem } from "../services/types";
import { UploadDropzone } from "../components/documents/UploadDropzone";
import { DocumentTable } from "../components/documents/DocumentTable";

export function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  const loadDocuments = useCallback(() => {
    api.get<DocumentItem[]>("/documents").then(({ data }) => setDocuments(data));
  }, []);

  useEffect(() => {
    loadDocuments();
    const timer = window.setInterval(loadDocuments, 5000);
    return () => window.clearInterval(timer);
  }, [loadDocuments]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Document Intelligence</h1>
        <p className="text-muted-foreground">Upload PDFs and track indexing status for semantic retrieval.</p>
      </div>
      <UploadDropzone onUploaded={loadDocuments} />
      <DocumentTable documents={documents} />
    </div>
  );
}
