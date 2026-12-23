import { useRef, useState } from "react";
import { Upload, FileText, Check } from "lucide-react";
import toast from "react-hot-toast";
import { request } from "../api/api.js";
import { useDispatch } from "react-redux";
import { api } from "../api/api.js";
import { Badge, Button, Field, Input, Modal, Select } from "./ui.jsx";
import { humanize } from "../lib/format.js";

const STEPS = ["File", "Map columns", "Review", "Done"];

export default function ImportWizard({ onClose }) {
  const dispatch = useDispatch();
  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null); const [text, setText] = useState("");
  const [prev, setPrev] = useState(null); const [mapping, setMapping] = useState({});
  const [tags, setTags] = useState(""); const [source, setSource] = useState("import");
  const [dry, setDry] = useState(null); const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const input = useRef(null);

  const call = async (fn) => { setBusy(true); setErr(null); try { await fn(); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  const load = (f) => call(async () => {
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) throw new Error("That file is over 8 MB. Split it and import in parts.");
    const t = await f.text(); setFile(f); setText(t);
    const r = await request({ url: "/contacts/import/preview", method: "POST", body: t, raw: true, headers: { "Content-Type": "text/csv" } });
    setPrev(r.data); setMapping(r.data.suggestedMapping ?? {}); setStep(1);
  });
  const run = (dryRun) => request({ url: "/contacts/import", method: "POST", body: text, raw: true, headers: { "Content-Type": "text/csv" }, params: { mapping: JSON.stringify(mapping), dryRun: String(dryRun), tags, source } });
  const mapped = Object.values(mapping);
  const matchable = mapped.includes("email") || mapped.includes("externalId");

  return (
    <Modal title="Import contacts" width="max-w-2xl" onClose={onClose} footer={<>
      {step === 0 && <Button onClick={onClose}>Cancel</Button>}
      {step === 1 && <><Button onClick={() => setStep(0)}>Back</Button><Button variant="primary" disabled={!matchable} loading={busy} onClick={() => call(async () => { setDry((await run(true)).data); setStep(2); })}>Check the file</Button></>}
      {step === 2 && <><Button onClick={() => setStep(1)}>Back</Button><Button variant="primary" loading={busy} onClick={() => call(async () => { const r = (await run(false)).data; setResult(r); dispatch(api.util.invalidateTags(["Contacts", "Segments", "Reports", "Tags"])); setStep(3); toast.success(`${r.created} created, ${r.updated} updated`); })}>Import {dry?.rows} rows</Button></>}
      {step === 3 && <Button variant="primary" onClick={onClose}>Close</Button>}
    </>}>
      <ol className="mb-5 flex gap-2 text-xs" aria-label="Progress">{STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={`flex flex-1 items-center gap-1.5 border-t-2 pt-2 ${i <= step ? "border-clay text-ink" : "border-line text-ink-soft"}`}>{i < step && <Check className="size-3.5" />}{s}</li>)}</ol>
      {err && <p role="alert" className="mb-3 rounded-md bg-bad/10 px-3 py-2 text-[13px] text-bad">{err}</p>}
      {step === 0 && (
        <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]); }} className="grid place-items-center rounded-xl border-2 border-dashed border-line px-6 py-12 text-center">
          <Upload aria-hidden className="mb-3 size-8 text-ink-soft" strokeWidth={1.4} />
          <p className="font-display text-[15px] font-semibold">Drop a CSV file here</p>
          <p className="mb-4 mt-1 text-[13px] text-ink-soft">First row is the header. Up to 5,000 rows. Comma, semicolon or tab separated.</p>
          <input ref={input} type="file" accept=".csv,text/csv,text/plain" className="sr-only" aria-label="Choose CSV file" onChange={(e) => load(e.target.files[0])} />
          <Button variant="primary" loading={busy} onClick={() => input.current.click()}>Choose file</Button>
        </div>)}
      {step === 1 && prev && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-[13px]"><FileText className="size-4 text-ink-soft" /><b>{file?.name}</b><span className="text-ink-soft">{prev.rows} rows</span></p>
          <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full text-[13px]"><thead><tr className="text-left text-xs text-ink-soft"><th className="px-3 py-2 font-medium">Column in your file</th><th className="px-3 py-2 font-medium">Example</th><th className="px-3 py-2 font-medium">Import as</th></tr></thead><tbody>
            {prev.headers.map((h, i) => <tr key={h} className="border-t border-line"><td className="px-3 py-2 font-medium">{h}</td><td className="max-w-40 truncate px-3 py-2 text-ink-soft">{prev.sample[0]?.[i]}</td><td className="px-3 py-2"><Select aria-label={`Map ${h}`} value={mapping[h] ?? "skip"} onChange={(e) => setMapping({ ...mapping, [h]: e.target.value })}><option value="skip">Skip this column</option>{prev.targets.map((t) => <option key={t} value={t}>{t === "consent.marketing" ? "Marketing consent (yes/no)" : humanize(t.replace(/([A-Z])/g, " $1"))}</option>)}<option value={`customFields.${h.replace(/[^A-Za-z0-9_ -]/g, "").slice(0, 60) || "field"}`}>Custom field: {h}</option></Select></td></tr>)}
          </tbody></table></div>
          {!matchable && <p role="alert" className="text-[13px] text-warn">Map one column to Email or External id so rows can be matched with existing contacts.</p>}
          <div className="grid grid-cols-2 gap-3"><Field label="Add tags to everyone" hint="Comma separated"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="spring-import" /></Field><Field label="Source"><Input value={source} onChange={(e) => setSource(e.target.value)} /></Field></div>
          <p className="text-xs text-ink-soft">Consent is only recorded when you map a consent column. Nobody is opted in by default.</p>
        </div>)}
      {step === 2 && dry && (
        <div className="space-y-3 text-[13px]">
          <div className="grid grid-cols-3 gap-3 text-center">{[["Will create", dry.created, "ok"], ["Will update", dry.updated, "clay"], ["Will skip", dry.failed, dry.failed ? "bad" : "neutral"]].map(([l, n, t]) => <div key={l} className="rounded-lg border border-line p-3"><p className="tnum font-display text-2xl font-semibold">{n}</p><Badge tone={t}>{l}</Badge></div>)}</div>
          {dry.errors.length > 0 && <div><p className="mb-1 font-medium">Rows with problems (they will be skipped)</p><ul className="max-h-40 overflow-y-auto rounded-lg border border-line text-xs">{dry.errors.map((e) => <li key={e.line} className="flex gap-3 border-b border-line px-3 py-1.5 last:border-0"><span className="tnum w-14 shrink-0 text-ink-soft">Line {e.line}</span><span>{e.message}</span></li>)}</ul></div>}
          <p className="text-ink-soft">Nothing has been changed yet. Existing contacts are matched by email and only the mapped fields are updated.</p>
        </div>)}
      {step === 3 && result && (
        <div className="space-y-2 py-4 text-center"><Check className="mx-auto size-9 text-ok" /><p className="font-display text-lg font-semibold">Import finished</p><p className="text-[13px] text-ink-soft"><b className="tnum text-ink">{result.created}</b> created, <b className="tnum text-ink">{result.updated}</b> updated, <b className="tnum text-ink">{result.failed}</b> skipped.</p>
          {result.errors.length > 0 && <ul className="mx-auto mt-2 max-h-32 max-w-md overflow-y-auto rounded-lg border border-line text-left text-xs">{result.errors.map((e) => <li key={e.line} className="border-b border-line px-3 py-1.5 last:border-0">Line {e.line}: {e.message}</li>)}</ul>}</div>)}
    </Modal>
  );
}
