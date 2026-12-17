"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { upload } from "@vercel/blob/client";
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, ImageIcon, LoaderCircle, Lock, Plus, RotateCcw, Trash2, UploadCloud, X } from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useId, useMemo, useState } from "react";
import { deleteUploadAction, registerUploadAction, saveContentAction } from "@/app/admin/actions";
import { IMAGE_LIBRARY } from "@/data/imageLibrary";
import { type ContentItem, type SectionContent, type SectionKey, SECTIONS } from "@/lib/siteContent";
import { UPLOAD_HINT, UPLOAD_MAX_BYTES, UPLOAD_TYPES, uploadPathFor } from "@/lib/uploads";
import { FormMessage } from "./ui";

type Field = { label: string; max: number; multiline?: boolean; optional?: boolean; readOnly?: boolean; hint?: string };

/** A text input with a live character count, styled like the rest of the dashboard. */
function TextInput({ field, value, onChange }: { field: Field; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const over = value.length > field.max;
  if (field.readOnly) {
    return (
      <div>
        <p className="mb-1.5 text-sm font-medium">{field.label}</p>
        <p className="flex items-center gap-2 rounded-full bg-black/[0.04] px-4 py-2.5 text-sm">
          <Lock aria-hidden="true" className="size-3.5 shrink-0 text-black/45" /> {value}
        </p>
        {field.hint && <p className="mt-1 text-xs text-black/50">{field.hint}</p>}
      </div>
    );
  }
  const shared = {
    id,
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
    "aria-invalid": over || undefined,
    "aria-describedby": `${id}-count`,
  };
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {field.label} {field.optional && <span className="font-normal text-black/50">(optional)</span>}
        </label>
        <span id={`${id}-count`} className={`text-xs tabular-nums ${over ? "font-semibold text-error" : "text-black/45"}`}>
          {value.length}/{field.max}
        </span>
      </div>
      {field.multiline ? (
        <textarea {...shared} rows={2} className="field field-sm min-h-[4.5rem] resize-y rounded-2xl bg-white" />
      ) : (
        <input {...shared} className="field field-sm bg-white" />
      )}
      {field.hint && <p className="mt-1 text-xs text-black/50">{field.hint}</p>}
    </div>
  );
}

export type Upload = { id: string; src: string; label: string };

type PickerProps = {
  value: string;
  aspect: string;
  label: string;
  onChange: (src: string) => void;
  uploads: Upload[];
  setUploads: React.Dispatch<React.SetStateAction<Upload[]>>;
  uploadsEnabled: boolean;
  /** Images used by any card in this editor right now: these can't be deleted. */
  inUse: Set<string>;
};

function Thumb({ src, label, selected, onSelect }: { src: string; label: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`group w-full rounded-xl p-1.5 text-left transition-colors ${selected ? "bg-sand-deep text-white" : "hover:bg-cream"}`}
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-cream">
        <Image src={src} alt="" fill sizes="220px" className="object-cover" />
        {selected && (
          <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-white text-sand-deep">
            <Check aria-hidden="true" className="size-4" />
          </span>
        )}
      </span>
      <span className="mt-1.5 block truncate px-1 text-xs font-medium">{label}</span>
    </button>
  );
}

function ImagePicker({ value, aspect, label, onChange, uploads, setUploads, uploadsEnabled, inUse }: PickerProps) {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputId = useId();

  const choose = (src: string) => {
    onChange(src);
    setOpen(false);
  };

  async function uploadFile(file: File) {
    setMessage(null);
    // Quick checks here for a fast answer; the upload token and the server check them again.
    if (!(UPLOAD_TYPES as readonly string[]).includes(file.type)) return setMessage({ ok: false, text: "Please choose a JPG, PNG, WebP or AVIF image." });
    if (file.size > UPLOAD_MAX_BYTES) return setMessage({ ok: false, text: `That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 4 MB.` });
    setProgress(0);
    try {
      const blob = await upload(uploadPathFor(file.name, file.type), file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        contentType: file.type,
        onUploadProgress: ({ percentage }) => setProgress(percentage),
      });
      const result = await registerUploadAction(blob.url, file.name.replace(/\.[^.]+$/, ""));
      if (!result.ok) return setMessage({ ok: false, text: result.message });
      setUploads((list) => [{ id: result.item.id, src: result.item.src, label: result.item.label }, ...list.filter((u) => u.id !== result.item.id)]);
      setMessage({ ok: true, text: "Uploaded. It is selected for this card." });
      onChange(result.item.src);
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error && error.message ? error.message.replace(/^Vercel Blob: /, "") : "The upload failed. Please try again." });
    } finally {
      setProgress(null);
    }
  }

  async function remove(item: Upload) {
    if (!window.confirm(`Delete "${item.label}" from the uploaded images? This can't be undone.`)) return;
    const result = await deleteUploadAction(item.id);
    setMessage({ ok: result.ok, text: result.message });
    if (result.ok) setUploads((list) => list.filter((u) => u.id !== item.id));
  }

  const busy = progress !== null;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <div className="relative overflow-hidden rounded-xl bg-cream" style={{ aspectRatio: aspect }}>
        <Image src={value} alt="" fill sizes="(min-width: 768px) 240px, 90vw" className="object-cover" />
        <Dialog.Trigger className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-white">
          <ImageIcon aria-hidden="true" className="size-3.5" /> Change image
          <span className="sr-only"> for {label}</span>
        </Dialog.Trigger>
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45 data-[state=open]:animate-[fade-in_200ms] data-[state=closed]:animate-[fade-out_150ms]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[88dvh] w-[min(48rem,94vw)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[1.25rem] bg-white shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-4 p-6 pb-3">
            <div>
              <Dialog.Title className="font-heading text-xl font-bold">Choose an image</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-black/60">Upload a new image or pick one from the library.</Dialog.Description>
            </div>
            <Dialog.Close disabled={busy} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-cream" aria-label="Close">
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>

          <div className="overflow-y-auto px-6 pb-6">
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
                  if (file && !busy) void uploadFile(file);
                }}
                className={`flex flex-col items-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                  dragging ? "border-sand-deep bg-cream" : "border-[#e2d9ce] bg-ivory hover:bg-cream"
                } ${busy ? "pointer-events-none" : ""}`}
              >
                <input
                  id={inputId}
                  type="file"
                  accept={UPLOAD_TYPES.join(",")}
                  className="sr-only"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void uploadFile(file);
                  }}
                />
                {busy ? (
                  <>
                    <LoaderCircle aria-hidden="true" className="size-6 animate-spin text-sand-deep" />
                    <span className="mt-2 text-sm font-semibold">Uploading… {Math.round(progress ?? 0)}%</span>
                    <span className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-black/10">
                      <span className="block h-full rounded-full bg-sand-deep transition-[width]" style={{ width: `${progress ?? 0}%` }} />
                    </span>
                  </>
                ) : (
                  <>
                    <UploadCloud aria-hidden="true" className="size-6 text-sand-deep" />
                    <span className="mt-2 text-sm font-semibold">Upload an image</span>
                    <span className="mt-0.5 text-xs text-black/55">Click to choose, or drop a file here. {UPLOAD_HINT}</span>
                  </>
                )}
              </label>
            ) : (
              <p className="rounded-2xl bg-ivory p-4 text-sm text-black/60">
                Image uploads are not set up yet (they need a Vercel Blob store). You can choose from the library.
              </p>
            )}
            {message && (
              <p role={message.ok ? "status" : "alert"} className={`mt-3 text-sm ${message.ok ? "text-success" : "text-error"}`}>
                {message.text}
              </p>
            )}

            {uploads.length > 0 && (
              <>
                <h3 className="eyebrow mt-6">Uploaded</h3>
                <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {uploads.map((item) => (
                    <li key={item.id} className="relative">
                      <Thumb src={item.src} label={item.label} selected={item.src === value} onSelect={() => choose(item.src)} />
                      {!inUse.has(item.src) && (
                        <button
                          type="button"
                          onClick={() => void remove(item)}
                          aria-label={`Delete ${item.label}`}
                          className="absolute left-3 top-3 grid size-7 place-items-center rounded-full bg-white/95 text-error shadow-sm hover:bg-white"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h3 className="eyebrow mt-6">Library</h3>
            <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {IMAGE_LIBRARY.map((image) => (
                <li key={image.src}>
                  <Thumb src={image.src} label={image.label} selected={image.src === value} onSelect={() => choose(image.src)} />
                </li>
              ))}
            </ul>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
const snapshot = (content: SectionContent) => JSON.stringify(content);

/**
 * One editor for every card section. What it shows (fields, limits, whether cards can be added)
 * comes from the section's definition in src/lib/siteContent.ts. The server validates everything
 * again on save.
 */
export function ContentEditor({
  sectionKey,
  initial,
  edited,
  uploads: initialUploads,
  uploadsEnabled,
}: {
  sectionKey: SectionKey;
  initial: SectionContent;
  edited: boolean;
  uploads: Upload[];
  uploadsEnabled: boolean;
}) {
  const def = SECTIONS[sectionKey];
  const [uploads, setUploads] = useState(initialUploads);
  const [content, setContent] = useState(initial);
  const [baseline, setBaseline] = useState(() => snapshot(initial));
  const [isEdited, setIsEdited] = useState(edited);
  const dirty = useMemo(() => snapshot(content) !== baseline, [content, baseline]);

  const [state, formAction, pending] = useActionState(async (prev: Awaited<ReturnType<typeof saveContentAction>>, formData: FormData) => {
    const result = await saveContentAction(prev, formData);
    if (result?.ok) {
      if (formData.get("intent") === "reset") {
        setContent(def.defaults);
        setBaseline(snapshot(def.defaults));
        setIsEdited(false);
      } else {
        setBaseline(String(formData.get("content")));
        setIsEdited(true);
      }
    }
    return result;
  }, null);

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setHeader = (key: "eyebrow" | "heading" | "intro", value: string) => setContent((c) => ({ ...c, [key]: value }));
  const setItem = (index: number, patch: Partial<ContentItem>) =>
    setContent((c) => ({ ...c, items: c.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) }));
  const move = (index: number, by: -1 | 1) =>
    setContent((c) => {
      const items = [...c.items];
      const [item] = items.splice(index, 1);
      items.splice(index + by, 0, item);
      return { ...c, items };
    });
  const remove = (index: number) => setContent((c) => ({ ...c, items: c.items.filter((_, i) => i !== index) }));
  const add = () =>
    setContent((c) => ({
      ...c,
      items: [...c.items, { id: newId(sectionKey), title: "", text: def.fields.text ? "" : undefined, image: def.defaults.items[0].image, visible: true }],
    }));

  const visibleCount = content.items.filter((item) => item.visible).length;
  const inUse = useMemo(() => new Set(content.items.map((item) => item.image)), [content.items]);

  return (
    <form action={formAction} className="mt-8 pb-28" noValidate>
      <input type="hidden" name="section" value={sectionKey} />
      <input type="hidden" name="content" value={snapshot(content)} />

      {def.note && <p className="mb-5 rounded-2xl border border-[#ece6dc] bg-ivory p-4 text-sm text-black/70">{def.note}</p>}

      <div className="grid items-start gap-5 xl:grid-cols-[20rem_minmax(0,1fr)]">
        <section aria-labelledby="heading-fields" className="admin-card space-y-4 p-6 xl:sticky xl:top-8">
          <h2 id="heading-fields" className="font-heading text-lg font-bold">
            Section heading
          </h2>
          <TextInput field={def.header.eyebrow} value={content.eyebrow} onChange={(v) => setHeader("eyebrow", v)} />
          <TextInput field={{ ...def.header.heading, multiline: true }} value={content.heading} onChange={(v) => setHeader("heading", v)} />
          {def.header.intro && <TextInput field={def.header.intro} value={content.intro ?? ""} onChange={(v) => setHeader("intro", v)} />}
        </section>

        <section aria-labelledby="cards" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="cards" className="font-heading text-lg font-bold">
                Cards
              </h2>
              <p className="text-sm text-black/60">
                {content.items.length} {def.itemLabel}s · {visibleCount} visible
                {def.shows ? ` · the page shows the first ${def.shows} visible` : ""}
              </p>
            </div>
            {!def.fixedItems && (
              <button type="button" onClick={add} disabled={content.items.length >= def.maxItems} className="btn btn-outline btn-sm">
                <Plus aria-hidden="true" className="size-4" /> Add {def.itemLabel}
              </button>
            )}
          </div>

          <ol className="space-y-4">
            {content.items.map((item, index) => {
              const name = item.title || `New ${def.itemLabel}`;
              const shownIndex = content.items.slice(0, index + 1).filter((i) => i.visible).length;
              const offPage = item.visible && def.shows !== undefined && shownIndex > def.shows;
              return (
                <li key={item.id} data-item={item.id} className={`admin-card p-4 sm:p-5 ${item.visible ? "" : "opacity-70"}`}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span className="grid size-6 place-items-center rounded-full bg-cream text-xs">{index + 1}</span>
                      <span className="max-w-[16rem] truncate">{name}</span>
                      {!item.visible && <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium text-black/60">Hidden</span>}
                      {offPage && <span className="rounded-full bg-[#fdf3e1] px-2 py-0.5 text-xs font-medium text-[#8a4b08]">Not shown: over {def.shows}</span>}
                      {sectionKey === "insights" && index === 0 && item.visible && (
                        <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-medium text-sand-deeper">Featured</span>
                      )}
                    </p>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${name} up`} className="grid size-9 place-items-center rounded-full hover:bg-cream disabled:opacity-30">
                        <ArrowUp aria-hidden="true" className="size-4" />
                      </button>
                      <button type="button" onClick={() => move(index, 1)} disabled={index === content.items.length - 1} aria-label={`Move ${name} down`} className="grid size-9 place-items-center rounded-full hover:bg-cream disabled:opacity-30">
                        <ArrowDown aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setItem(index, { visible: !item.visible })}
                        aria-pressed={!item.visible}
                        aria-label={item.visible ? `Hide ${name}` : `Show ${name}`}
                        className="grid size-9 place-items-center rounded-full hover:bg-cream"
                      >
                        {item.visible ? <Eye aria-hidden="true" className="size-4" /> : <EyeOff aria-hidden="true" className="size-4" />}
                      </button>
                      {!def.fixedItems && (
                        <button type="button" onClick={() => remove(index)} aria-label={`Remove ${name}`} className="grid size-9 place-items-center rounded-full text-error hover:bg-[#fdecea]">
                          <Trash2 aria-hidden="true" className="size-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-[15rem_minmax(0,1fr)]">
                    <div>
                      <ImagePicker
                        value={item.image}
                        aspect={def.image.aspect}
                        label={name}
                        onChange={(image) => setItem(index, { image })}
                        uploads={uploads}
                        setUploads={setUploads}
                        uploadsEnabled={uploadsEnabled}
                        inUse={inUse}
                      />
                      <p className="mt-1.5 text-xs text-black/50">{def.image.hint}</p>
                    </div>
                    <div className="space-y-3">
                      <TextInput field={def.fields.title} value={item.title} onChange={(title) => setItem(index, { title })} />
                      {def.fields.text && <TextInput field={def.fields.text} value={item.text ?? ""} onChange={(text) => setItem(index, { text })} />}
                      {def.fields.author && (
                        <TextInput field={def.fields.author} value={item.author ?? ""} onChange={(author) => setItem(index, { author })} />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {/* Save bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#ece6dc] bg-white/95 backdrop-blur lg:left-[17rem]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-3 px-5 py-3 sm:px-8 lg:px-12">
          <div className="mr-auto min-w-0 text-sm" aria-live="polite">
            {state?.message && !dirty ? (
              <FormMessage state={state} />
            ) : state?.ok === false ? (
              <FormMessage state={state} />
            ) : dirty ? (
              <span className="font-medium text-[#8a4b08]">Unsaved changes</span>
            ) : (
              <span className="text-black/50">All changes saved</span>
            )}
          </div>
          {isEdited && (
            <button
              type="submit"
              name="intent"
              value="reset"
              disabled={pending}
              onClick={(event) => {
                if (!window.confirm(`Restore the original ${def.label} content from the design? Your edits to this section will be lost.`)) event.preventDefault();
              }}
              className="btn btn-outline btn-sm"
            >
              <RotateCcw aria-hidden="true" className="size-4" /> Restore original
            </button>
          )}
          <button type="submit" name="intent" value="save" disabled={pending || !dirty} className="btn btn-sand btn-sm min-w-36">
            {pending && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
            {pending ? "Saving…" : "Save and publish"}
          </button>
        </div>
      </div>
    </form>
  );
}
