"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { Faq, SiteContent } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { Badge, Card, Confirm, Empty, ErrorBox, Label, Loading, Modal, PageHeader, Segmented, button, buttonDanger, buttonQuiet, input, useToast } from "../kit";

type Field = { key: keyof SiteContent; label: string; hint: string; max: number; rows?: number };

const GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: "Landing page",
    fields: [
      { key: "heroHeadline", label: "Main headline", hint: "Empty keeps the built-in headline.", max: 120 },
      { key: "heroSubheading", label: "Subheading", hint: "Small label above the headline.", max: 200 },
      { key: "heroDescription", label: "Hero description", hint: "Short paragraph under the headline.", max: 600, rows: 3 },
      { key: "announcement", label: "Announcement bar", hint: "One line at the top of the public pages. Empty hides it.", max: 300 },
    ],
  },
  {
    title: "About page",
    fields: [
      { key: "aboutHeading", label: "About heading", hint: "Title of the About page.", max: 120 },
      { key: "aboutBody", label: "About text", hint: "Mission, purpose or fundraising details. Plain text only.", max: 2000, rows: 5 },
    ],
  },
  {
    title: "Contact and footer",
    fields: [
      { key: "supportEmail", label: "Public support email", hint: "Shown on the contact page and footer.", max: 120 },
      { key: "footerText", label: "Footer note", hint: "Small line in the public footer.", max: 300 },
    ],
  },
];

export function ContentSection() {
  const [view, setView] = useState<"text" | "faq">("text");
  return (
    <div className="space-y-4">
      <PageHeader title="Website content" description="Changes appear on the public website as soon as they are saved." />
      <Segmented label="Content type" options={[{ value: "text", label: "Page text" }, { value: "faq", label: "FAQ" }]} value={view} onChange={setView} />
      {view === "text" ? <PageText /> : <FaqManager />}
    </div>
  );
}

function PageText() {
  const toast = useToast();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.content();
    if (result.ok) setContent(result.value);
    else setError(result.error);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!content) return;
    setBusy(true);
    const result = await adminApi.saveContent(content);
    setBusy(false);
    if (!result.ok) return toast.push("error", result.error);
    setContent(result.value);
    toast.push("success", "Website text saved.");
  }

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!content) return <Loading label="Loading the website text…" />;

  return (
    <form onSubmit={save} className="space-y-4">
      {GROUPS.map((group) => (
        <Card key={group.title} title={group.title}>
          <div className="grid gap-4 sm:grid-cols-2">
            {group.fields.map((f) => (
              <div key={f.key} className={f.rows ? "sm:col-span-2" : undefined}>
                <Label htmlFor={`c-${f.key}`}>{f.label}</Label>
                {f.rows ? (
                  <textarea id={`c-${f.key}`} rows={f.rows} value={content[f.key]} onChange={(e) => setContent({ ...content, [f.key]: e.target.value })} maxLength={f.max} className={input} />
                ) : (
                  <input id={`c-${f.key}`} value={content[f.key]} onChange={(e) => setContent({ ...content, [f.key]: e.target.value })} maxLength={f.max} className={input} />
                )}
                <p className="mt-1 text-xs text-text-muted">{f.hint}</p>
              </div>
            ))}
          </div>
        </Card>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={button}>{busy ? "Saving…" : "Save changes"}</button>
        <button type="button" disabled={busy} onClick={() => void load()} className={buttonQuiet}>Cancel changes</button>
      </div>
    </form>
  );
}

type Draft = Omit<Faq, "id"> & { id?: string };

function FaqManager() {
  const toast = useToast();
  const [rows, setRows] = useState<Faq[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<Faq | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.faqs();
    if (result.ok) setRows(result.value.rows);
    else setError(result.error);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    const result = draft.id ? await adminApi.updateFaq({ ...draft, id: draft.id }) : await adminApi.createFaq(draft);
    setBusy(false);
    if (!result.ok) return toast.push("error", result.error);
    setDraft(null);
    toast.push("success", "Question saved.");
    await load();
  }

  async function update(input: Parameters<typeof adminApi.updateFaq>[0]) {
    const result = await adminApi.updateFaq(input);
    if (!result.ok) toast.push("error", result.error);
    return result.ok;
  }

  // Renumbers the whole list, so entries with equal numbers still move.
  async function move(index: number, step: -1 | 1) {
    if (!rows) return;
    const next = [...rows];
    const [moved] = next.splice(index, 1);
    next.splice(index + step, 0, moved!);
    setBusy(true);
    for (const [i, faq] of next.entries()) {
      if (faq.sortOrder !== i + 1 && !(await update({ id: faq.id, sortOrder: i + 1 }))) break;
    }
    await load();
    setBusy(false);
  }

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!rows) return <Loading label="Loading the questions…" />;

  return (
    <>
      <button type="button" onClick={() => setDraft({ question: "", answer: "", sortOrder: rows.length + 1, active: true })} className={button}>
        <Plus size={14} aria-hidden="true" /> Add question
      </button>
      {rows.length === 0 ? (
        <Empty>No questions yet. The public FAQ page is empty.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((f, i) => (
            <li key={f.id} className="vt-card rounded-2xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="text-sm font-bold text-text">{f.question} {f.active ? null : <Badge>hidden</Badge>}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-text-muted">{f.answer}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" disabled={busy || i === 0} onClick={() => void move(i, -1)} aria-label="Move up" className={cn(buttonQuiet, "px-2.5")}><ArrowUp size={14} aria-hidden="true" /></button>
                  <button type="button" disabled={busy || i === rows.length - 1} onClick={() => void move(i, 1)} aria-label="Move down" className={cn(buttonQuiet, "px-2.5")}><ArrowDown size={14} aria-hidden="true" /></button>
                  <button type="button" onClick={async () => { if (await update({ id: f.id, active: !f.active })) await load(); }} className={cn(buttonQuiet, "px-3 text-xs")}>{f.active ? "Hide" : "Show"}</button>
                  <button type="button" onClick={() => setDraft({ ...f })} aria-label="Edit question" className={cn(buttonQuiet, "px-2.5")}><Pencil size={14} aria-hidden="true" /></button>
                  <button type="button" onClick={() => setDeleting(f)} aria-label="Delete question" className={cn(buttonDanger, "px-2.5")}><Trash2 size={14} aria-hidden="true" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {draft ? (
        <Modal title={draft.id ? "Edit question" : "Add question"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-3">
            <div>
              <Label htmlFor="faq-q">Question</Label>
              <input id="faq-q" value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} maxLength={200} className={input} />
            </div>
            <div>
              <Label htmlFor="faq-a">Answer</Label>
              <textarea id="faq-a" rows={5} value={draft.answer} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} maxLength={1000} className={input} />
            </div>
            <label className="flex items-center gap-2 text-sm text-text">
              <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Show on the public FAQ page
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="submit" disabled={busy} className={button}>{busy ? "Saving…" : "Save question"}</button>
              <button type="button" onClick={() => setDraft(null)} className={buttonQuiet}>Cancel</button>
            </div>
          </form>
        </Modal>
      ) : null}

      <Confirm
        open={Boolean(deleting)}
        danger
        title="Delete this question?"
        body={deleting?.question}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const result = await adminApi.deleteFaq(deleting.id);
          setDeleting(null);
          if (!result.ok) return toast.push("error", result.error);
          toast.push("success", "Question deleted.");
          await load();
        }}
      />
    </>
  );
}
