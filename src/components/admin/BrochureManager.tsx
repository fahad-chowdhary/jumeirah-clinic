"use client";

import { upload } from "@vercel/blob/client";
import { ExternalLink, FileText, LoaderCircle, RotateCcw, UploadCloud } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { registerBrochureAction, restoreBrochureAction } from "@/app/admin/actions";
import { brochureHref, type Locale } from "@/i18n/config";
import { BROCHURE_MAX_BYTES, BROCHURE_TYPE, brochurePathFor } from "@/lib/uploads";
import { Card } from "./ui";

type Current = { custom: boolean; name: string; size?: number; detail: string };

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const LANGUAGES: { value: Locale; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
];

export function BrochureManager({ current: all, uploadsEnabled }: { current: Record<Locale, Current>; uploadsEnabled: boolean }) {
  // Each language has its own brochure; the page shows one at a time.
  const [lang, setLang] = useState<Locale>("en");
  const current = all[lang];
  const language = lang === "ar" ? "Arabic" : "English";
  const href = brochureHref(lang);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [restoring, startRestore] = useTransition();
  // Changes after each upload, so the preview reloads the new file.
  const [version, setVersion] = useState(0);
  const inputId = useId();
  const busy = progress !== null || restoring;

  async function send(file: File) {
    setMessage(null);
    // Quick checks for a fast answer; the upload token and the server check again.
    if (file.type !== BROCHURE_TYPE && !file.name.toLowerCase().endsWith(".pdf")) return setMessage({ ok: false, text: "Please choose a PDF file." });
    if (file.size > BROCHURE_MAX_BYTES) return setMessage({ ok: false, text: `That file is ${mb(file.size)}. The limit is 10 MB.` });
    setProgress(0);
    try {
      const blob = await upload(brochurePathFor(file.name), file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        contentType: BROCHURE_TYPE,
        onUploadProgress: ({ percentage }) => setProgress(percentage),
      });
      const result = await registerBrochureAction(blob.url, file.name, lang);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) setVersion((v) => v + 1);
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error && error.message ? error.message.replace(/^Vercel Blob: /, "") : "The upload failed. Please try again." });
    } finally {
      setProgress(null);
    }
  }

  function restore() {
    if (!window.confirm(`Go back to the default ${language} brochure? The uploaded PDF will be deleted.`)) return;
    startRestore(async () => {
      const result = await restoreBrochureAction(lang);
      setMessage({ ok: result.ok, text: result.message });
      setVersion((v) => v + 1);
    });
  }

  return (
    <>
    <div role="tablist" aria-label="Brochure language" className="mt-8 inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-[#ece6dc]">
      {LANGUAGES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          role="tab"
          aria-selected={lang === value}
          disabled={busy}
          onClick={() => {
            setLang(value);
            setMessage(null);
          }}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
            lang === value ? "bg-sand-deep text-white" : "text-black/70 hover:bg-cream"
          }`}
        >
          <span lang={value}>{label}</span>
          {all[value].custom && <span className={`size-1.5 rounded-full ${lang === value ? "bg-white" : "bg-sand-deep"}`} aria-label="(uploaded)" />}
        </button>
      ))}
    </div>
    <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <Card title="Preview" description={`What people see when they open the ${language} brochure link.`}>
        <div className="p-6 pt-4">
          <iframe
            key={`${lang}-${version}`}
            src={`${href}${href.includes("?") ? "&" : "?"}v=${version}`}
            title={`Current ${language} brochure`}
            className="h-[34rem] w-full rounded-xl border border-[#ece6dc] bg-ivory"
          />
        </div>
      </Card>

      <div className="space-y-5">
        <Card title={`Current ${language} brochure`}>
          <div className="p-6 pt-4">
            <div className="flex items-start gap-3 rounded-2xl bg-ivory p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fdecea] text-error">
                <FileText aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold [overflow-wrap:anywhere]">{current.name}</p>
                <p className="mt-0.5 text-xs text-black/55">
                  {current.size ? `${mb(current.size)} · ` : ""}
                  {current.detail}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={href} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                <ExternalLink aria-hidden="true" className="size-4" /> Open
              </a>
              {current.custom && (
                <button type="button" onClick={restore} disabled={busy} className="btn btn-outline btn-sm">
                  {restoring ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <RotateCcw aria-hidden="true" className="size-4" />}
                  Restore default
                </button>
              )}
            </div>
            <p className="mt-4 text-xs text-black/55">
              Every {language} link uses <code className="rounded bg-black/5 px-1">{href}</code>, which always opens the current file, so a
              new brochure also reaches people who received the email earlier.
            </p>
          </div>
        </Card>

        <Card title={`Upload a new ${language} brochure`} description="PDF, up to 10 MB. It replaces the current one straight away.">
          <div className="p-6 pt-4">
            {uploadsEnabled ? (
              <label
                htmlFor={inputId}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  const file = event.dataTransfer.files[0];
                  if (file && !busy) void send(file);
                }}
                className={`flex flex-col items-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragging ? "border-sand-deep bg-cream" : "border-[#e2d9ce] bg-ivory hover:bg-cream"
                } ${busy ? "pointer-events-none" : ""}`}
              >
                <input
                  id={inputId}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void send(file);
                  }}
                />
                {progress !== null ? (
                  <>
                    <LoaderCircle aria-hidden="true" className="size-6 animate-spin text-sand-deep" />
                    <span className="mt-2 text-sm font-semibold">Uploading… {Math.round(progress)}%</span>
                    <span className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-black/10">
                      <span className="block h-full rounded-full bg-sand-deep transition-[width]" style={{ width: `${progress}%` }} />
                    </span>
                  </>
                ) : (
                  <>
                    <UploadCloud aria-hidden="true" className="size-6 text-sand-deep" />
                    <span className="mt-2 text-sm font-semibold">Choose a PDF</span>
                    <span className="mt-0.5 text-xs text-black/55">or drop it here</span>
                  </>
                )}
              </label>
            ) : (
              <p className="rounded-2xl bg-ivory p-4 text-sm text-black/60">Uploads are not set up yet (they need a Vercel Blob store).</p>
            )}
            {message && (
              <p role={message.ok ? "status" : "alert"} className={`mt-3 text-sm ${message.ok ? "text-success" : "text-error"}`}>
                {message.text}
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
    </>
  );
}
