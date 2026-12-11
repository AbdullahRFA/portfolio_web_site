"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

type ResumeFile = {
  id: string;
  display_name: string;
  storage_path: string;
  created_at: string;
  updated_at: string;
};

const MAX_FILE_SIZE = 25 * 1024 * 1024;

async function responseError(response: Response) {
  try {
    const body = await response.json();
    return typeof body.error === "string" ? body.error : "The request could not be completed.";
  } catch {
    return "The request could not be completed.";
  }
}

function defaultDisplayName(file: File) {
  return file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();
}

async function verifyPdf(file: File) {
  if (!/\.pdf$/i.test(file.name) || file.size === 0 || file.size > MAX_FILE_SIZE) {
    throw new Error(`${file.name}: choose a PDF file smaller than 25 MB.`);
  }
  const signature = await file.slice(0, 5).text();
  if (signature !== "%PDF-") throw new Error(`${file.name}: this file does not appear to be a valid PDF.`);
}

export default function AdminResumesPage() {
  const [resumes, setResumes] = useState<ResumeFile[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [displayNames, setDisplayNames] = useState<string[]>([]);
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadResumes = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/resumes", { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json();
      setResumes(body.resumes ?? []);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load resumes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResumes();
  }, [loadResumes]);

  function selectFiles(fileList: FileList | null) {
    const nextFiles = Array.from(fileList ?? []);
    setFiles(nextFiles);
    setDisplayNames(nextFiles.map(defaultDisplayName));
    setError("");
    setNotice("");
  }

  async function requestUpload(file: File) {
    const response = await fetch("/api/admin/resumes/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ originalName: file.name, fileSize: file.size }),
    });
    if (!response.ok) throw new Error(await responseError(response));
    const { path, token } = await response.json();

    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .uploadToSignedUrl(path, token, file, { contentType: "application/pdf", upsert: false });
    if (uploadError) throw new Error(`${file.name}: ${uploadError.message}`);
    return path as string;
  }

  async function cleanupUnregisteredUpload(storagePath: string) {
    await fetch("/api/admin/resumes/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storagePath }),
    });
  }

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.length) return;
    setIsSaving(true);
    setError("");
    setNotice("");

    let uploadedCount = 0;
    const failures: string[] = [];

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      let uploadedPath = "";
      let registered = false;
      try {
        await verifyPdf(file);
        const displayName = displayNames[index]?.trim();
        if (!displayName || displayName.length > 120) {
          throw new Error(`${file.name}: enter a display name up to 120 characters.`);
        }

        uploadedPath = await requestUpload(file);
        const response = await fetch("/api/admin/resumes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayName, storagePath: uploadedPath }),
        });
        if (!response.ok) throw new Error(await responseError(response));
        registered = true;
        uploadedCount += 1;
      } catch (uploadError) {
        failures.push(uploadError instanceof Error ? uploadError.message : `${file.name}: upload failed.`);
      } finally {
        if (uploadedPath && !registered) await cleanupUnregisteredUpload(uploadedPath);
      }
    }

    setFiles([]);
    setDisplayNames([]);
    const fileInput = document.getElementById("resume-files") as HTMLInputElement | null;
    if (fileInput) fileInput.value = "";
    if (uploadedCount) {
      setNotice(`${uploadedCount} resume${uploadedCount === 1 ? "" : "s"} uploaded.`);
      await loadResumes();
    }
    if (failures.length) setError(failures.join(" "));
    setIsSaving(false);
  }

  function beginEdit(resume: ResumeFile) {
    setEditingId(resume.id);
    setEditName(resume.display_name);
    setReplacementFile(null);
    setError("");
    setNotice("");
  }

  async function handleUpdate(event: React.FormEvent<HTMLFormElement>, resume: ResumeFile) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setNotice("");
    let uploadedPath = "";

    try {
      if (!editName.trim() || editName.trim().length > 120) {
        throw new Error("Enter a display name up to 120 characters.");
      }
      if (replacementFile) {
        await verifyPdf(replacementFile);
        uploadedPath = await requestUpload(replacementFile);
      }

      const response = await fetch(`/api/admin/resumes/${resume.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: editName.trim(), storagePath: uploadedPath || undefined }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const result = await response.json();
      if (result.cleanupWarning) setNotice("Resume updated, but the previous file could not be cleaned up.");
      else setNotice("Resume updated.");
      setEditingId("");
      setReplacementFile(null);
      await loadResumes();
    } catch (updateError) {
      if (uploadedPath) await cleanupUnregisteredUpload(uploadedPath);
      setError(updateError instanceof Error ? updateError.message : "Could not update this resume.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(resume: ResumeFile) {
    if (!window.confirm(`Delete “${resume.display_name}” and its PDF file? This cannot be undone.`)) return;
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/resumes/${resume.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await responseError(response));
      const result = await response.json();
      setNotice(result.cleanupWarning ? "Resume deleted; its storage file needs cleanup." : "Resume deleted.");
      await loadResumes();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this resume.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-8">
      <header>
        <h1 className="text-3xl font-black text-zinc-50">Resume library</h1>
        <p className="mt-2 text-sm text-zinc-400">Upload multiple PDFs, set their public display names, replace files, or remove old resumes.</p>
      </header>

      <section className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div>
          <h2 className="text-lg font-bold text-zinc-100">Upload resumes</h2>
          <p className="mt-1 text-sm text-zinc-500">PDF files only, up to 25 MB each. Visitors will see the display names you set.</p>
        </div>
        <form onSubmit={handleUpload} className="space-y-5">
          <label htmlFor="resume-files" className="block text-xs font-bold uppercase tracking-widest text-zinc-500">Choose one or more PDF files</label>
          <input
            id="resume-files"
            type="file"
            accept="application/pdf,.pdf"
            multiple
            onChange={(event) => selectFiles(event.target.files)}
            className="block w-full text-sm text-zinc-300 file:mr-4 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-4 file:py-2.5 file:font-bold file:text-zinc-100 hover:file:bg-zinc-700"
          />
          {files.length > 0 && (
            <div className="space-y-3">
              {files.map((file, index) => (
                <div key={`${file.name}-${file.lastModified}-${index}`} className="grid gap-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center">
                  <p className="truncate text-sm text-zinc-400" title={file.name}>{file.name}</p>
                  <label className="sr-only" htmlFor={`resume-display-${index}`}>Display name for {file.name}</label>
                  <input
                    id={`resume-display-${index}`}
                    type="text"
                    maxLength={120}
                    required
                    value={displayNames[index] ?? ""}
                    onChange={(event) => setDisplayNames((current) => current.map((name, nameIndex) => nameIndex === index ? event.target.value : name))}
                    placeholder="Display name, e.g. Abdullah_SQA_Resume"
                    className="min-w-0 rounded-lg border border-zinc-800 bg-zinc-900 p-2.5 text-sm text-zinc-100 outline-none focus:border-cyan-500"
                  />
                </div>
              ))}
            </div>
          )}
          <button type="submit" disabled={isSaving || files.length === 0} className="rounded-xl bg-cyan-500 px-5 py-3 font-bold text-zinc-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50">
            {isSaving ? "Uploading…" : `Upload ${files.length || "selected"} resume${files.length === 1 ? "" : "s"}`}
          </button>
        </form>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">{notice}</p>}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-zinc-100">Available resumes</h2>
            <p className="mt-1 text-sm text-zinc-500">These names appear in the public Download Resume menu.</p>
          </div>
          <button type="button" onClick={() => void loadResumes()} disabled={loading} className="rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 disabled:opacity-50">
            {loading ? "Refreshing…" : "Refresh list"}
          </button>
        </div>

        {loading && resumes.length === 0 && <p className="text-sm text-zinc-500">Loading resumes…</p>}
        {!loading && resumes.length === 0 && <p className="text-sm text-zinc-500">No resumes uploaded yet.</p>}
        <div className="grid gap-3">
          {resumes.map((resume) => (
            <article key={resume.id} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
              {editingId === resume.id ? (
                <form onSubmit={(event) => void handleUpdate(event, resume)} className="space-y-4">
                  <div>
                    <label htmlFor={`edit-name-${resume.id}`} className="text-xs font-bold text-zinc-400">Display name</label>
                    <input id={`edit-name-${resume.id}`} type="text" maxLength={120} required value={editName} onChange={(event) => setEditName(event.target.value)} className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 outline-none focus:border-cyan-500" />
                  </div>
                  <div>
                    <label htmlFor={`replace-file-${resume.id}`} className="text-xs font-bold text-zinc-400">Replace PDF (optional)</label>
                    <input id={`replace-file-${resume.id}`} type="file" accept="application/pdf,.pdf" onChange={(event) => setReplacementFile(event.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm text-zinc-300 file:mr-4 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-4 file:py-2 file:font-bold file:text-zinc-100" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={isSaving} className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-zinc-950 hover:bg-cyan-400 disabled:opacity-50">{isSaving ? "Saving…" : "Save changes"}</button>
                    <button type="button" onClick={() => { setEditingId(""); setReplacementFile(null); }} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-zinc-100">{resume.display_name}</h3>
                    <p className="mt-1 text-xs text-zinc-500">PDF · Added {new Date(resume.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => beginEdit(resume)} disabled={isSaving} className="rounded-lg border border-zinc-700 px-3 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-50">Edit</button>
                    <button type="button" onClick={() => void handleDelete(resume)} disabled={isSaving} className="rounded-lg border border-red-500/30 px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50">Delete</button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
