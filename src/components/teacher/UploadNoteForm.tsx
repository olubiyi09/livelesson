"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { Field, Select, TextInput } from "@/components/forms/Field";
import { buttonClasses } from "@/components/ui/Button";
import { Icon, icons } from "@/components/ui/Icon";
import { Feedback } from "./TeacherForms";

export type MeetingOption = { value: string; label: string; title: string };

type Result = { error?: string; field?: "session" | "title" | "file"; notice?: string };

function size(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Choose the class meeting, give a title, pick the PDF. Sent to /api/staff/notes. */
export function UploadNoteForm({
  meetings,
  selected,
  maxBytes,
  maxLabel,
}: {
  meetings: MeetingOption[];
  selected?: string;
  maxBytes: number;
  maxLabel: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [meeting, setMeeting] = useState(selected ?? meetings[0]?.value ?? "");
  const [title, setTitle] = useState(meetings.find((m) => m.value === meeting)?.title ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>({});

  function choose(next: File | undefined | null) {
    setResult({});
    if (!next) return setFile(null);
    if (next.type && next.type !== "application/pdf" && !next.name.toLowerCase().endsWith(".pdf")) {
      setFile(null);
      return setResult({ error: "Choose a PDF file.", field: "file" });
    }
    if (next.size > maxBytes) {
      setFile(null);
      return setResult({ error: `That PDF is ${size(next.size)}. The most you can upload is ${maxLabel}.`, field: "file" });
    }
    setFile(next);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return setResult({ error: "Choose the PDF to upload.", field: "file" });
    setBusy(true);
    setResult({});
    const body = new FormData();
    body.set("session", meeting);
    body.set("title", title);
    body.set("kind", (event.currentTarget.elements.namedItem("kind") as RadioNodeList).value);
    body.set("file", file);
    try {
      const response = await fetch("/api/staff/notes", { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as Result;
      if (!response.ok || data.error) {
        setResult({ error: data.error ?? "The upload did not finish. Try again.", field: data.field });
      } else {
        setResult({ notice: data.notice });
        setFile(null);
        if (input.current) input.current.value = "";
        router.refresh();
      }
    } catch {
      setResult({ error: "The upload did not finish. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  if (!meetings.length) {
    return <p className="rounded-xl bg-canvas p-3 text-[13px] text-muted">After you teach a class, it shows here so you can add its notes.</p>;
  }

  const fileError = result.field === "file" ? result.error : undefined;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
      <Field id="n-session" label="Class" error={result.field === "session" ? result.error : undefined}>
        <Select
          id="n-session"
          value={meeting}
          onChange={(e) => {
            setMeeting(e.target.value);
            setTitle(meetings.find((m) => m.value === e.target.value)?.title ?? title);
          }}
        >
          {meetings.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="n-title" label="Title shown to students" error={result.field === "title" ? result.error : undefined}>
        <TextInput id="n-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
      </Field>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[13px] font-semibold">This is</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "note", label: "The class notes" },
            { value: "material", label: "Extra material" },
          ].map((k) => (
            <label
              key={k.value}
              className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] border-field bg-white px-3 text-sm font-semibold has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-dark has-focus-visible:ring-3 has-focus-visible:ring-sky/40"
            >
              <input type="radio" name="kind" value={k.value} defaultChecked={k.value === "note"} className="size-4 accent-brand" />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold" id="n-file-label">
          PDF
        </span>
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-7 text-center has-focus-visible:ring-3 has-focus-visible:ring-sky/40 ${
            dragging ? "border-brand bg-brand-soft" : fileError ? "border-danger bg-danger-soft/40" : "border-line-strong bg-canvas/60 hover:border-brand"
          }`}
        >
          <Icon d={icons.upload} className="size-6 text-brand" />
          <b className="text-[14px]">Drop the PDF here, or choose a file</b>
          <span className="text-[12.5px] text-muted">PDF only, up to {maxLabel}</span>
          <input
            ref={input}
            type="file"
            accept="application/pdf,.pdf"
            aria-labelledby="n-file-label"
            aria-invalid={fileError ? true : undefined}
            aria-describedby={fileError ? "n-file-error" : undefined}
            className="sr-only"
            onChange={(e) => choose(e.target.files?.[0])}
          />
        </label>
        {fileError && (
          <p id="n-file-error" className="text-[12.5px] font-medium text-danger">
            {fileError}
          </p>
        )}
      </div>

      {file && (
        <div className="flex items-center gap-3 rounded-xl border border-line p-3">
          <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-lg bg-stone-soft">
            <Icon d={icons.file} className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[13.5px]">{file.name}</b>
            <span className="text-[12px] text-muted">{size(file.size)}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              if (input.current) input.current.value = "";
            }}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Remove
          </button>
        </div>
      )}

      <Feedback state={{ error: result.field ? undefined : result.error, notice: result.notice }} />
      <button
        type="submit"
        disabled={busy}
        className={buttonClasses({ className: "min-h-14 w-full text-base disabled:cursor-not-allowed disabled:opacity-60" })}
      >
        {busy ? "Uploading…" : "Upload notes"}
      </button>
      <p className="text-[12.5px] text-muted">Students see the notes straight away. To add a formula sheet or another file, upload it as extra material.</p>
    </form>
  );
}
