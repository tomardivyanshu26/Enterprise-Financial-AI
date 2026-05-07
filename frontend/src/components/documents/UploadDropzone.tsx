import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../../services/api";
import { Button } from "../ui/button";

export function UploadDropzone({ onUploaded }: { onUploaded: () => void }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (!acceptedFiles.length) return;
      const formData = new FormData();
      acceptedFiles.forEach((file) => formData.append("files", file));
      setUploading(true);
      setProgress(0);
      try {
        await api.post("/documents/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (event) => setProgress(Math.round((event.loaded * 100) / (event.total || 1))),
        });
        toast.success("Documents queued for AI indexing");
        onUploaded();
      } catch {
        toast.error("Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [onUploaded],
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    multiple: true,
    noClick: true,
  });

  return (
    <div
      {...getRootProps()}
      className="rounded-lg border border-dashed border-border bg-card p-8 text-center transition hover:border-primary"
    >
      <input {...getInputProps()} />
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-muted">
        <UploadCloud className="text-primary" />
      </div>
      <div className="text-lg font-semibold">{isDragActive ? "Drop PDFs to ingest" : "Upload financial reports"}</div>
      <div className="mt-1 text-sm text-muted-foreground">10-Ks, annual reports, earnings decks, and investor documents</div>
      <Button className="mt-5" onClick={open} disabled={uploading}>
        <UploadCloud size={16} />
        Select PDFs
      </Button>
      {uploading && (
        <div className="mx-auto mt-5 h-2 max-w-md overflow-hidden rounded bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}
