import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login, register, token } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("Enterprise Analyst");
  const [email, setEmail] = useState("analyst@example.com");
  const [password, setPassword] = useState("SecurePass123");
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to="/" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(fullName, email, password);
    } catch {
      toast.error("Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_0.95fr]">
      <section className="flex flex-col justify-between border-r border-border bg-card p-8">
        <div>
          <div className="flex items-center gap-3 text-xl font-semibold">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ShieldCheck size={22} />
            </div>
            FinSight AI
          </div>
          <div className="mt-16 max-w-2xl">
            <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Financial documents, queried like institutional research.</h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Upload annual reports, 10-Ks, earnings releases, and investor PDFs. Ask questions with citation-aware AI answers grounded in your filings.
            </p>
          </div>
        </div>
        <div className="grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
          <span>JWT secured</span>
          <span>FAISS retrieval</span>
          <span>Groq inference</span>
        </div>
      </section>
      <section className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-6">
          <div className="mb-6">
            <div className="text-2xl font-semibold">{mode === "login" ? "Sign in" : "Create workspace"}</div>
            <div className="text-sm text-muted-foreground">Access your enterprise analyst console.</div>
          </div>
          <form className="space-y-4" onSubmit={submit}>
            {mode === "register" && <Input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Full name" />}
            <Input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" type="email" />
            <Input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" type="password" />
            <Button className="w-full" disabled={loading}>
              {loading ? "Working..." : mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>
          <Button className="mt-3 w-full" variant="ghost" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Need an account?" : "Already registered?"}
          </Button>
        </Card>
      </section>
    </div>
  );
}
