"use client";
import { useState } from "react";
import { json } from "@/components/ui";

function SignInForm() {
  const [email, setEmail] = useState("pm@example.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    const r = await fetch("/api/auth/sign-in/email", json("POST", { email, password }));
    if (r.ok) location.href = "/project";
    else setError((await r.json().catch(() => null))?.message ?? "Sign-in failed");
  }
  return (
    <form className="card auth" data-ui-id="login.form" onSubmit={submit} style={{ width: "100%", maxWidth: 380 }}>
      <div className="logo">Grid<span>KYC</span></div>
      <div className="muted" style={{ marginBottom: 14 }}>Project office assistant for substation projects</div>
      <label>Demo account
        <select value={email} onChange={(e) => setEmail(e.target.value)}>
          <option value="pm@example.com">Project manager</option><option value="admin@example.com">Org admin</option>
          <option value="site@example.com">Site / documents</option><option value="client@example.com">Client (read-only)</option>
        </select>
      </label>
      <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
      {error && <p className="err">{error}</p>}
      <button className="btn p w">Sign in</button>
      <p className="muted">The demo password is DEMO_PASSWORD in .env.local.</p>
    </form>
  );
}

export default function Login() {
  return (
    <div id="authwrap">
      <div className="authside">
        <div className="logo">Grid<span>KYC</span></div>
        <h2>Less chasing, more building</h2>
        <ul>
          <li><b>Documents to numbers.</b> Invoices and requirements become checked data.</li>
          <li><b>One list of what is late.</b> Tasks with owners and dates.</li>
          <li><b>Answers with quotes.</b> Answers quote the source, or say they do not know.</li>
        </ul>
        <p className="muted">Sample data. Fictional company and projects.</p>
      </div>
      <div className="authmain"><SignInForm /></div>
    </div>
  );
}
