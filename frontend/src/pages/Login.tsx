// Sign-in: brand panel with a drawn scene, role cards, crew list.
import { ArrowLeft, ArrowRight, ChevronDown, ClipboardList, HardHat, LayoutDashboard, Lock, ShieldCheck, ShoppingCart, Sun, Truck, Warehouse } from "lucide-react";
import { ReactNode, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../lib/api";
import { HOME, useAuth } from "../lib/auth";
import { useFetch } from "../lib/useFetch";
import { Avatar, Button, cx, ErrorState, Field, Input } from "../ui";

/** Drawn scene: rooftops with panels, the warehouse and a truck on the road (SVG, no images). */
function Scene() {
  return (
    <svg viewBox="0 0 520 300" className="w-full h-auto" role="img" aria-label="Illustration: solar rooftops, the GPC warehouse and a delivery truck">
      <circle cx="430" cy="62" r="34" fill="var(--sun)" />
      <path d="M0 238 H520 V300 H0Z" fill="#E6EDF5" />
      <path d="M0 262 H520" stroke="#C9D6E5" strokeWidth="10" />
      <path d="M0 262 H520" stroke="#fff" strokeWidth="1.5" strokeDasharray="14 12" />
      {/* houses with panels */}
      {[[18, 150], [120, 170]].map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y + 30} width="88" height={238 - y - 30} fill="#fff" stroke="#C9D6E5" />
          <path d={`M${x - 8} ${y + 32} L${x + 44} ${y} L${x + 96} ${y + 32}Z`} fill="#DDE6F0" />
          {[0, 1, 2].map((k) => <path key={k} d={`M${x + 50 + k * 13} ${y + 6 + k * 8} l12 7 l-10 6 l-12 -7z`} fill="var(--brand)" opacity=".9" />)}
          <rect x={x + 34} y={y + 62} width="20" height={238 - y - 62} fill="#DDE6F0" />
        </g>
      ))}
      {/* warehouse */}
      <path d="M250 238 V138 L330 108 L410 138 V238Z" fill="#fff" stroke="#C9D6E5" />
      <rect x="292" y="178" width="76" height="60" fill="#DDE6F0" />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M292 ${186 + k * 13} H368`} stroke="#C9D6E5" />)}
      <rect x="258" y="146" width="30" height="10" rx="2" fill="var(--w1)" /><rect x="372" y="146" width="30" height="10" rx="2" fill="var(--w2)" />
      <text x="330" y="168" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">GPC</text>
      {/* truck */}
      <g transform="translate(408 222)">
        <rect x="0" y="0" width="62" height="34" rx="4" fill="#fff" stroke="#C9D6E5" />
        <path d="M62 10 H82 L94 22 V34 H62Z" fill="var(--brand)" />
        <circle cx="16" cy="38" r="8" fill="var(--ink)" /><circle cx="78" cy="38" r="8" fill="var(--ink)" />
        <rect x="8" y="9" width="24" height="10" rx="2" fill="var(--success)" />
      </g>
    </svg>
  );
}

const ROLES: { role: string; title: string; desk: string; icon: ReactNode; tint: string }[] = [
  { role: "pm", title: "Project manager", desk: "Plan, dispatch and close projects", icon: <LayoutDashboard size={22} aria-hidden />, tint: "bg-brand-tint text-brand" },
  { role: "wh1", title: "Warehouse 1", desk: "Heavy: panels, stones, rails", icon: <Warehouse size={22} aria-hidden />, tint: "bg-w1 text-white" },
  { role: "wh2", title: "Warehouse 2", desk: "Small: inverters, breakers, cables", icon: <Warehouse size={22} aria-hidden />, tint: "bg-w2 text-ink" },
  { role: "purchasing", title: "Purchasing", desk: "Stock runway and orders", icon: <ShoppingCart size={22} aria-hidden />, tint: "bg-ok-bg text-ok" },
  { role: "tech_eng", title: "Technical engineer", desk: "Site visits and surveys", icon: <HardHat size={22} aria-hidden />, tint: "bg-risk-bg text-risk" },
  { role: "tech_mgr", title: "Technical manager", desk: "Approve sized kits", icon: <ShieldCheck size={22} aria-hidden />, tint: "bg-ink text-white" },
];

export default function Login() {
  const { data, error } = useFetch<any[]>("/auth/users");
  const { login } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [crewOpen, setCrewOpen] = useState(false);
  const [who, setWho] = useState<any | null>(null);
  const [pw, setPw] = useState("");
  const pick = (u: any) => { setWho(u); setPw(""); setErr(null); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!who || !pw) return;
    setBusy(who.employee_id); setErr(null);
    try { const u = await login(who.employee_id, pw); nav(HOME[u.app_role]); }
    catch (x) { setErr(x as ApiError); setPw(""); } finally { setBusy(null); }
  };
  const crew = (data ?? []).filter((u) => u.app_role === "crew");

  return (
    <div className="min-h-dvh grid lg:grid-cols-[minmax(380px,520px)_1fr] bg-paper">
      <aside className="bg-surface p-8 lg:p-12 flex flex-col gap-8 shadow-[1px_0_0_var(--line)]">
        <div className="flex items-center gap-3">
          <img src="/gpc-mark.png" alt="" className="h-11 w-auto" />
          <div className="leading-none"><p className="text-xl font-semibold tracking-tight">GPC<span className="text-brand">Ops</span></p>
            <p className="text-sm text-muted mt-1">Green Power Company</p></div>
        </div>
        <div>
          <h1 className="text-xl leading-tight max-w-[20ch]">From the first call to the warranty, one project card.</h1>
          <p className="text-muted mt-2 max-w-[44ch]">Planning, warehouses, dispatch and crews for solar installations in Sfax.</p>
        </div>
        <div className="mt-auto"><Scene /></div>
      </aside>

      <main className="p-6 lg:p-14 flex flex-col justify-center max-w-3xl w-full mx-auto">
                {who ? (
          <form onSubmit={submit} className="panel rounded-2xl p-6 max-w-md w-full" aria-label="Sign in">
            <button type="button" onClick={() => { setWho(null); setErr(null); }} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink mb-4 cursor-pointer">
              <ArrowLeft size={15} aria-hidden />Choose another desk</button>
            <div className="flex items-center gap-3 mb-5">
              <Avatar name={who.name} size={48} />
              <div><p className="font-semibold text-md">{who.name}</p><p className="text-sm text-muted">{who.role} · <span className="mono">{who.employee_id}</span></p></div>
            </div>
            <Field label="Password" htmlFor="pw" error={err?.status === 401 ? err.message : undefined}>
              <Input id="pw" type="password" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)}
                aria-invalid={err?.status === 401} className="h-12 text-md" />
            </Field>
            {err && err.status !== 401 && <div className="mt-3"><ErrorState error={err} /></div>}
            <Button type="submit" variant="primary" size="lg" className="w-full mt-5" loading={!!busy} disabled={!pw} icon={<Lock size={16} aria-hidden />}>Sign in</Button>
          </form>
        ) : (<>
        <h2 className="text-xl mt-3">Choose your desk</h2>
        <p className="text-muted mt-1">Each role opens its own workspace.</p>
        {error && <div className="mt-6"><ErrorState error={error} /></div>}

        <div className="grid sm:grid-cols-2 gap-4 mt-7">
          {ROLES.map((r) => {
            const u = (data ?? []).find((x) => x.app_role === r.role);
            return (
              <button key={r.role} disabled={!u || !!busy} onClick={() => u && pick(u)}
                className="group text-left panel rounded-2xl p-5 flex flex-col gap-4 cursor-pointer hover:shadow-pop hover:-translate-y-0.5 t-motion transition disabled:opacity-60 disabled:cursor-default">
                <span className="flex items-center justify-between">
                  <span className={cx("w-12 h-12 rounded-xl grid place-items-center", r.tint)}>{r.icon}</span>
                  <ArrowRight size={18} className="text-muted group-hover:text-brand" aria-hidden />
                </span>
                <span><span className="block text-md font-semibold">{r.title}</span><span className="block text-sm text-muted">{r.desk}</span></span>
                <span className="flex items-center gap-2 pt-3 border-t border-line">
                  {u ? <><Avatar name={u.name} size={28} /><span className="text-sm truncate">{u.name}</span><span className="mono text-xs text-muted ml-auto">{u.employee_id}</span></>
                    : <span className="skeleton h-4 w-32" />}
                </span>
              </button>
            );
          })}
        </div>

        <section className="panel rounded-2xl mt-4">
          <button onClick={() => setCrewOpen(!crewOpen)} aria-expanded={crewOpen}
            className="w-full flex items-center gap-4 p-5 text-left cursor-pointer">
            <span className="w-12 h-12 rounded-xl grid place-items-center bg-ink text-white"><Truck size={22} aria-hidden /></span>
            <span className="flex-1"><span className="block text-md font-semibold">Field crew</span><span className="block text-sm text-muted">Phone app: mission, gate, photos</span></span>
            <span className="flex -space-x-1.5">{crew.slice(0, 4).map((u) => <Avatar key={u.employee_id} name={u.name} size={28} ring />)}</span>
            <ChevronDown size={18} className={cx("text-muted t-motion transition-transform", crewOpen && "rotate-180")} aria-hidden />
          </button>
          {crewOpen && (
            <ul className="grid sm:grid-cols-2 gap-2 px-5 pb-5">
              {crew.map((u) => (
                <li key={u.employee_id}>
                  <button onClick={() => pick(u)} disabled={!!busy}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-paper text-left cursor-pointer">
                    <Avatar name={u.name} size={36} />
                    <span className="min-w-0 flex-1"><span className="block text-sm font-medium truncate">{u.name}</span>
                      <span className="block text-xs text-muted">{[u.is_driver && "Driver", u.electrician_certified && "Electrician"].filter(Boolean).join(" · ") || "Installer"}</span></span>
                    <span className="mono text-xs text-muted">{u.employee_id}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="mt-4 rounded-2xl border border-line bg-brand-tint p-5 flex flex-wrap items-center gap-3">
          <Sun size={22} className="text-brand" aria-hidden />
          <span className="flex-1 min-w-[200px]"><span className="block font-semibold">Are you a client?</span>
            <span className="block text-sm text-muted">Ask for a solar installation or follow your request.</span></span>
          <Link to="/request" className="h-10 px-4 rounded-lg bg-brand text-white grid place-items-center font-medium hover:opacity-90">Request an installation</Link>
          <Link to="/track" className="h-10 px-4 rounded-lg border border-line-strong bg-surface grid place-items-center font-medium hover:bg-paper">Track my request</Link>
        </div>
        </>)}
        <p className="mt-6 text-xs text-muted flex items-center gap-1.5"><ClipboardList size={14} aria-hidden />Access is limited to GPC staff. Every action is logged.</p>
      </main>
    </div>
  );
}
