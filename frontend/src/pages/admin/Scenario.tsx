// Scenario (administrator only): business date and the client events of the regional scenario. Staff act in their own screens.
import { CalendarClock, Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { api, ApiError } from "../../lib/api";
import { day } from "../../lib/format";
import { useFetch } from "../../lib/useFetch";
import { Button, Chip, Dialog, ErrorState, PageHeader, useToast } from "../../ui";

const START: [string, string][] = [
  ["Completed installations", "Projects in after-sales in Sfax and Mahdia: history, tests, STEG reception, payments."],
  ["Materials ready, no driver", "A00137 (Sakiet Ezzit): carts merged; plan the trip to create the delivery note."],
  ["Sousse, 50% paid", "A00010: waiting for another eligible project within 100 km (Regions page)."],
];

export default function Scenario() {
  const { data, error, reload } = useFetch<any>("/admin/scenario");
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [confirm, setConfirm] = useState(false);
  const run = async (key: string, fn: () => Promise<any>, ok: string) => {
    setBusy(key); setErr(null);
    try { await fn(); toast({ kind: "ok", title: ok }); reload(); } catch (e) { setErr(e as ApiError); } finally { setBusy(null); }
  };
  return (
    <div className="max-w-[1000px] flex flex-col gap-5">
      <PageHeader title="Scenario" context="Business date and client events. Every other step is done by the staff in their own screens." />
      {(error || err) && <ErrorState error={(error || err)!} retry={reload} />}
      <section className="panel p-5 flex flex-wrap items-center gap-4">
        <CalendarClock size={28} className="text-brand" aria-hidden />
        <div className="flex-1 min-w-[200px]">
          <p className="text-sm text-muted">Business date</p>
          <p className="text-2xl font-semibold">{data ? day(data.business_date) : "…"}</p>
          {data?.offset_days > 0 && <p className="text-sm text-risk">{`${data.offset_days} days after today's date`}</p>}
        </div>
        <Button loading={busy === "d1"} onClick={() => run("d1", () => api("/admin/scenario/advance", { body: { days: 1 } }), "One day later")}>+1 day</Button>
        <Button variant="primary" loading={busy === "d7"} onClick={() => run("d7", () => api("/admin/scenario/advance", { body: { days: 7 } }), "One week later")}>+1 week</Button>
        <Button variant="danger" icon={<RotateCcw size={16} aria-hidden />} onClick={() => setConfirm(true)}>Reset</Button>
      </section>
      <section className="panel p-5">
        <h2 className="font-semibold mb-3">Starting situation</h2>
        <ul className="flex flex-col gap-2 text-sm">{START.map(([t, d]) => <li key={t}><span className="font-medium">{t}</span> · <span className="text-muted">{d}</span></li>)}</ul>
      </section>
      <section className="panel">
        <h2 className="font-semibold px-5 h-12 flex items-center border-b border-line">Client events</h2>
        <ol className="divide-y divide-line">{(data?.events ?? []).map((e: any, i: number) => (
          <li key={e.key} className="px-5 py-4 flex flex-wrap items-center gap-4">
            <span className="w-8 h-8 rounded-full bg-paper grid place-items-center font-semibold shrink-0">{i + 1}</span>
            <div className="flex-1 min-w-[220px]">
              <p className="font-medium">{e.title}</p>
              <p className="text-sm text-muted">{`Then: ${e.next}`}</p>
              {e.done && <p className="text-sm mt-1"><span className="mono">{e.project_id}</span> · <span className="text-muted">tracking code</span> <span className="mono">{e.tracking_code}</span></p>}
            </div>
            {e.done ? <Chip kind="ok">Done</Chip>
              : <Button variant="primary" icon={<Play size={15} aria-hidden />} loading={busy === e.key}
                onClick={() => run(e.key, () => api(`/admin/scenario/events/${e.key}`, { body: {} }), e.title)}>Run</Button>}
          </li>))}</ol>
        <p className="px-5 pb-4 text-sm text-muted">Recommended order: 1, 2, then +1 week, then 3.</p>
      </section>
      <Dialog open={confirm} title="Reset to the starting situation?" onClose={() => setConfirm(false)}
        actions={<><Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="danger" loading={busy === "reset"} onClick={() => run("reset", async () => { await api("/admin/scenario/reset", { body: {} }); setConfirm(false); }, "Reset done")}>Reset</Button></>}>
        <p>All data returns to the starting situation and the business date to today. Passwords do not change.</p>
      </Dialog>
    </div>
  );
}
