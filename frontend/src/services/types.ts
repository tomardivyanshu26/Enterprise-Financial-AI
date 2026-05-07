export interface User {
  id: number;
  email: string;
  full_name: string;
}

export interface DocumentItem {
  id: number;
  filename: string;
  original_filename: string;
  status: "queued" | "processing" | "processed" | "failed";
  page_count: number;
  chunk_count: number;
  error_message?: string | null;
  created_at: string;
  processed_at?: string | null;
}

export interface Citation {
  document_id?: number;
  document_name: string;
  page?: number;
  chunk?: number;
  excerpt: string;
  score?: number;
}

export interface ChatMessage {
  id?: number;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  created_at?: string;
}

export interface DashboardStats {
  documents: number;
  processed_documents: number;
  questions_asked: number;
  total_chunks: number;
}
