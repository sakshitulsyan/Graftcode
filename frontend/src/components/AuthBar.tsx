import { useState } from "react";
import { KeyRound, LogOut, ShieldCheck, UserPlus } from "lucide-react";
import type { AuthSessionResponse } from "@graft/auth-service";
import { AuthService } from "../graft/config";

interface AuthBarProps {
  session: AuthSessionResponse | null;
  onSessionChange: (next: AuthSessionResponse | null) => void;
  onNotify: (type: "success" | "error", msg: string) => void;
}

const DEMO_USERS = [
  { label: "Maya Lin (Admin)", email: "maya@graftpulse.dev", pass: "graftpulse123" },
  { label: "Alex Rivera (Customer)", email: "alex@graftpulse.dev", pass: "graftpulse123" },
  { label: "Priya Nair (Customer)", email: "priya@graftpulse.dev", pass: "graftpulse123" }
];

export function AuthBar({ session, onSessionChange, onNotify }: AuthBarProps) {
  const [busy, setBusy] = useState(false);
  const [modalMode, setModalMode] = useState<"login" | "register" | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function quickLogin(demoEmail: string, demoPass: string) {
    setBusy(true);
    try {
      const next = await AuthService.login(demoEmail, demoPass);
      onSessionChange(next);
      onNotify("success", `Authenticated as ${next.user.name} (${next.user.role}) via AuthService Graft.`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next =
        modalMode === "register"
          ? await AuthService.register(name, email, password, "customer")
          : await AuthService.login(email, password);
      onSessionChange(next);
      setModalMode(null);
      setName("");
      setEmail("");
      setPassword("");
      onNotify("success", `Signed in as ${next.user.name}.`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    if (!session) return;
    setBusy(true);
    try {
      await AuthService.logout(session.token);
      onSessionChange(null);
      onNotify("success", "Session terminated via AuthService.logout().");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="auth-bar">
        <div className="auth-accounts">
          <span className="pill pill-indigo">
            <ShieldCheck size={14} />
            FE-BE AuthService
          </span>
          {session ? (
            <span className="pill pill-green">
              {session.user.name} · {session.user.role.toUpperCase()} ({session.user.tier})
            </span>
          ) : (
            <span className="pill pill-amber">Not signed in</span>
          )}
          <span className="muted" style={{ fontSize: "0.8rem" }}>
            Quick switch:
          </span>
          {DEMO_USERS.map((demo) => (
            <button
              key={demo.email}
              type="button"
              className="btn btn-sm"
              disabled={busy}
              onClick={() => quickLogin(demo.email, demo.pass)}
            >
              {demo.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setModalMode("login")}
          >
            <KeyRound size={14} />
            Sign In
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setModalMode("register")}
          >
            <UserPlus size={14} />
            Register
          </button>
          {session && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              disabled={busy}
              onClick={handleLogout}
            >
              <LogOut size={14} />
              Sign Out
            </button>
          )}
        </div>
      </section>

      {modalMode && (
        <div className="modal-backdrop" onClick={() => setModalMode(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>
              {modalMode === "register" ? "Create GraftPulse Account" : "Sign In via AuthService"}
            </h3>
            <form className="form-stack" onSubmit={handleSubmit}>
              {modalMode === "register" && (
                <input
                  className="input"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}
              <input
                className="input"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
                <button type="button" className="btn" onClick={() => setModalMode(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {modalMode === "register" ? "Register & Sign In" : "Sign In"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
