// New project: client, map pin, BOM template (editable kit with live M1 check), dates, STEG status.
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../../lib/api";
import { isoDay } from "../../lib/format";
import { useFetch } from "../../lib/useFetch";
import { Button, Chip, ErrorState, Field, Input, PageHeader, Panel, Reasons, Select, useToast, WarehouseChip } from "../../ui";
import KitDiagram from "../../parts/KitDiagram";
import { PartTag } from "../../parts/PartIcon";
import MapView from "../../ui/MapView";

const TOWNS: Record<string, [number, number]> = {
  "Sfax ville": [34.7406, 10.7603], "Sakiet Ezzit": [34.80, 10.76], "Sakiet Eddaier": [34.795, 10.80], Gremda: [34.79, 10.72],
  "El Ain": [34.765, 10.725], Chihia: [34.805, 10.69], Thyna: [34.68, 10.70], Agareb: [34.7333, 10.5333],
  Jebeniana: [35.0333, 10.9167], Mahres: [34.5222, 10.4958], Skhira: [34.3006, 10.0719], Kerkennah: [34.7167, 11.1833],
};

export default function NewProject() {
  const tpl = useFetch<{ templates: Record<string, any[]>; items: any[] }>("/templates");
  const nav = useNavigate();
  const toast = useToast();
  const soon = new Date(Date.now() + 7 * 864e5);
  const [f, setF] = useState({ client_name: "", town: "Sfax ville", lat: 34.7406, lon: 10.7603, payment_pct: 50, template_id: "T3.6",
    requested_date: isoDay(soon), launch_date: isoDay(soon), steg_status: "approved", contract_value_tnd: 9800 });
  const [lines, setLines] = useState<Record<string, number>>({});
  const [check, setCheck] = useState<any>(null);
  const [touched, setTouched] = useState(false);
  const [err, setErr] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!tpl.data) return;
    setLines(Object.fromEntries(tpl.data.templates[f.template_id].map((l) => [l.sku, l.qty])));
  }, [tpl.data, f.template_id]);

  useEffect(() => {
    if (!Object.keys(lines).length) return;
    const t = setTimeout(() => api("/projects/check-kit", { body: { template_id: f.template_id, lines } }).then(setCheck).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [lines, f.template_id]);

  const items = useMemo(() => Object.fromEntries((tpl.data?.items ?? []).map((i) => [i.sku, i])), [tpl.data]);
  const nameErr = touched && f.client_name.trim().length < 3 ? "Enter the client's name (at least 3 letters)." : undefined;
  const dateErr = f.launch_date && f.launch_date < isoDay(new Date()) ? "Launch date is in the past." : undefined;
  const kitOptions = (tpl.data?.items ?? []).filter((i) => !(i.sku in lines));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (f.client_name.trim().length < 3 || dateErr) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<any>("/projects", { body: { ...f, lines, launch_date: f.launch_date || null } });
      toast({ kind: r.compat.ok ? "ok" : "risk", title: `Project ${r.project_id} created`,
        body: r.compat.ok ? "Kit compatible. Launch date proposed." : "Kit is not compatible: fix the materials before accepting." });
      nav(`/pm/projects/${r.project_id}`);
    } catch (e2) {
      setErr(e2 as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="max-w-[1200px]" noValidate>
      <PageHeader title="New project" context="Client, location, materials and launch date. The kit is checked as you edit it."
        action={<Button variant="primary" type="submit" loading={busy}>Create project</Button>} />
      {err && <div className="mb-4"><ErrorState error={err} /></div>}
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel title="Client and location" id="np-client">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Client name" htmlFor="client" error={nameErr} hint="Visible to the manager and the crew only, never to warehouses.">
                <Input id="client" value={f.client_name} aria-invalid={!!nameErr} onBlur={() => setTouched(true)}
                  onChange={(e) => set("client_name", e.target.value)} autoComplete="off" />
              </Field>
            </div>
            <Field label="Town or district" htmlFor="town">
              <Select id="town" value={f.town} onChange={(e) => { const [la, lo] = TOWNS[e.target.value]; setF((x) => ({ ...x, town: e.target.value, lat: la, lon: lo })); }}>
                {Object.keys(TOWNS).map((t) => <option key={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Location" hint="Click the map to place the pin.">
              <p className="mono h-9 flex items-center">{f.lat.toFixed(5)}, {f.lon.toFixed(5)}</p>
            </Field>
          </div>
          <div className="mt-3">
            <MapView height={260} center={[f.lat, f.lon]} zoom={11} onPick={(lat, lon) => setF((x) => ({ ...x, lat, lon }))}
              points={[{ id: "pin", lat: f.lat, lon: f.lon, kind: "project", label: "New project", selected: true }]} />
          </div>
        </Panel>

        <Panel title="Contract and dates" id="np-dates">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Paid up front" htmlFor="pay" hint="100% paid projects rank first.">
              <Select id="pay" value={f.payment_pct} onChange={(e) => set("payment_pct", +e.target.value)}>
                <option value={50}>50%</option><option value={100}>100%</option>
              </Select>
            </Field>
            <Field label="Contract value (TND)" htmlFor="val">
              <Input id="val" type="number" min={0} step={50} value={f.contract_value_tnd} onChange={(e) => set("contract_value_tnd", +e.target.value)} />
            </Field>
            <Field label="Requested by client" htmlFor="req">
              <Input id="req" type="date" value={f.requested_date} onChange={(e) => set("requested_date", e.target.value)} />
            </Field>
            <Field label="Proposed launch date" htmlFor="launch" error={dateErr} hint="Leave empty to keep the card in New.">
              <Input id="launch" type="date" value={f.launch_date} aria-invalid={!!dateErr} onChange={(e) => set("launch_date", e.target.value)} />
            </Field>
            <Field label="STEG approval" htmlFor="steg" hint="Pending blocks the card after acceptance (R11).">
              <Select id="steg" value={f.steg_status} onChange={(e) => set("steg_status", e.target.value)}>
                <option value="approved">Approved</option><option value="pending">Pending</option>
              </Select>
            </Field>
            <Field label="BOM template" htmlFor="tpl">
              <Select id="tpl" value={f.template_id} onChange={(e) => set("template_id", e.target.value)}>
                <option value="T3.6">T3.6 — 3.6 kWp, 8 × 450 W</option><option value="T5.5">T5.5 — 5.5 kWp, 10 × 550 W</option>
              </Select>
            </Field>
          </div>
        </Panel>

        <Panel title="Materials" id="np-mat" className="lg:col-span-2" bodyClass="p-0"
          action={check && (check.ok ? <Chip kind="ok">Kit compatible</Chip> : <Chip kind="blocked">Kit not compatible</Chip>)}>
          <div className="p-4 border-b border-line">
            <KitDiagram lines={lines} checks={check?.checks}
              template={tpl.data ? Object.fromEntries(tpl.data.templates[f.template_id].map((l) => [l.sku, l.qty])) : undefined} />
          </div>
          <div className="grid lg:grid-cols-[1.4fr_1fr]">
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-line text-muted"><th className="text-left font-medium h-9 px-4">SKU</th>
                  <th className="text-left font-medium px-3">Item</th><th className="text-left font-medium px-3">Warehouse</th>
                  <th className="text-right font-medium px-4">Quantity</th></tr></thead>
                <tbody>
                  {Object.entries(lines).map(([sku, q]) => (
                    <tr key={sku} className="border-b border-line h-10">
                      <td className="px-4 py-1"><PartTag sku={sku} /></td>
                      <td className="px-3">{items[sku]?.name}</td>
                      <td className="px-3">{items[sku] && <WarehouseChip wh={items[sku].warehouse} />}</td>
                      <td className="px-4 text-right">
                        <input type="number" min={0} value={q} aria-label={`Quantity of ${sku}`}
                          onChange={(e) => setLines((x) => ({ ...x, [sku]: Math.max(0, +e.target.value) }))}
                          className="w-20 h-8 px-2 text-right mono rounded border border-line-strong" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {kitOptions.length > 0 && (
                <div className="p-3 flex items-center gap-2">
                  <label htmlFor="add-sku" className="text-sm text-muted">Add item</label>
                  <Select id="add-sku" value="" onChange={(e) => e.target.value && setLines((x) => ({ ...x, [e.target.value]: 1 }))}>
                    <option value="">Choose…</option>
                    {kitOptions.map((i) => <option key={i.sku} value={i.sku}>{i.sku} — {i.name}</option>)}
                  </Select>
                </div>
              )}
            </div>
            <div className="border-t lg:border-t-0 lg:border-l border-line p-4">
              <h3 className="text-sm font-medium mb-2">Compatibility check (M1)</h3>
              {!check && <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-4" />)}</div>}
              {check && (
                <div className="space-y-3">
                  {check.checks.filter((c: any) => !c.ok).length > 0 && <Reasons items={check.checks.filter((c: any) => !c.ok).map((c: any) => `${c.rule}: ${c.message}`)} />}
                  <Reasons kind="ok" items={check.checks.filter((c: any) => c.ok).map((c: any) => c.message)} />
                </div>
              )}
            </div>
          </div>
        </Panel>
      </div>
    </form>
  );
}
