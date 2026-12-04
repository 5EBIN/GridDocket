"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { call, json, ROLE_NAMES, useData } from "./ui";

type Me = { id: string; name: string; email: string; role: string };
type Ctx = { me: Me; projects: { id: string; name: string }[]; projectId: string; setProjectId: (id: string) => void };
const AppContext = createContext<Ctx | null>(null);
export const useApp = () => useContext(AppContext)!;

const NAV = [
  ["Work", [["/project", "Project", "admin,pm,site,client"], ["/inbox", "Document inbox", "admin,pm,site"]]],
  ["Track", [["/actions", "Actions", "admin,pm,site"]]],
] as const;
// Seam: GridDesk screens not built yet.
const LATER = ["Submittals & RFIs", "Reports", "Approvals", "Team & roles"];

function OrgSwitcher() {
  return <div className="org" data-ui-id="shell.org"><span className="av sm">NP</span><span>Northfield Power Projects</span></div>;
}
function ProjectSwitcher({ projects, value, onChange }: { projects: Ctx["projects"]; value: string; onChange: (v: string) => void }) {
  return (
    <select className="proj-switch" data-ui-id="shell.projects" value={value} onChange={(e) => onChange(e.target.value)}>
      {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}
function SignOutButton() {
  return <button className="btn w" data-ui-id="shell.signout" onClick={async () => { await call("/api/auth/sign-out", json("POST", {})); location.href = "/login"; }}>Sign out</button>;
}
function NavUser({ me }: { me: Me }) {
  return (
    <div className="side-foot" data-ui-id="shell.user">
      <div className="user"><span className="av">{me.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span><span>{me.name}<small>{ROLE_NAMES[me.role]}</small></span></div>
      <SignOutButton />
    </div>
  );
}

function App({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const me = useData<Me>("/api/me");
  const projects = useData<Ctx["projects"]>("/api/projects");
  const [projectId, setProjectId] = useState("alreem");
  useEffect(() => { if (path === "/") router.replace("/project"); }, [path, router]);
  if (!me.data || !projects.data) return <main className="muted">{me.error || projects.error || "Loading…"}</main>;
  return (
    <AppContext.Provider value={{ me: me.data, projects: projects.data, projectId, setProjectId }}>
      <div className="app">
        <nav className="side">
          <div className="logo">Grid<span>KYC</span></div>
          <OrgSwitcher />
          <ProjectSwitcher projects={projects.data} value={projectId} onChange={setProjectId} />
          {NAV.map(([group, items]) => {
            const visible = items.filter(([, , roles]) => roles.split(",").includes(me.data!.role));
            return visible.length > 0 && (
              <div key={group}>
                <div className="navgrp">{group}</div>
                {visible.map(([href, label]) => <Link key={href} href={href} className={path.startsWith(href) ? "active" : ""}>{label}</Link>)}
              </div>
            );
          })}
          <div className="navgrp">Planned</div>
          {LATER.map((l) => <div key={l} className="muted" style={{ padding: "4px 10px" }}>{l}</div>)}
          <NavUser me={me.data} />
        </nav>
        <div className="mainwrap"><main><div className="rolebar">Viewing as {ROLE_NAMES[me.data.role]} · sample data</div>{children}</main></div>
      </div>
    </AppContext.Provider>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  return usePathname() === "/login" ? <>{children}</> : <App>{children}</App>;
}
