"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { updateApplicationStatus } from "../actions";

type ApplicationStatus = "submitted" | "under_review" | "sent_to_university" | "accepted" | "rejected";

const statuses: Array<{ value: ApplicationStatus; label: string }> = [
  { value: "submitted", label: "Dikirim" },
  { value: "under_review", label: "Sedang direview" },
  { value: "sent_to_university", label: "Diproses ke kampus" },
  { value: "accepted", label: "Diterima" },
  { value: "rejected", label: "Ditolak" },
];

export function ApplicationStatusEditor({
  applicationId,
  currentStatus,
  currentAcceptedMajor,
  majorsList = [],
}: {
  applicationId: string;
  currentStatus: string;
  currentAcceptedMajor?: string | null;
  majorsList?: string[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ApplicationStatus>(
    (statuses.some((item) => item.value === currentStatus) ? currentStatus : "submitted") as ApplicationStatus
  );
  const [acceptedMajor, setAcceptedMajor] = useState(currentAcceptedMajor ?? "");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const saveLockRef = useRef(false);

  const isFinalStatus = currentStatus === "accepted" || currentStatus === "rejected";
  const isUnchanged = status === currentStatus;

  const uniqueMajors = useMemo(
    () => Array.from(new Set(majorsList.map((m) => m.trim()).filter(Boolean))),
    [majorsList]
  );

  const filteredMajors = useMemo(() => {
    const q = acceptedMajor.trim().toLowerCase();
    if (!q) return uniqueMajors;
    return uniqueMajors.filter((major) => major.toLowerCase().includes(q));
  }, [acceptedMajor, uniqueMajors]);

  async function save() {
    if (saveLockRef.current || saving || isFinalStatus || isUnchanged) return;
    setError("");
    setMessage("");

    if (status === "accepted" && !acceptedMajor.trim()) {
      setError("Jurusan diterima wajib diisi.");
      return;
    }

    saveLockRef.current = true;
    setSaving(true);
    try {
      const result = await updateApplicationStatus(
        applicationId,
        status,
        status === "accepted" ? acceptedMajor.trim() : undefined
      );
      if (result.error) {
        setError(result.error);
      } else {
        setMessage("Timeline berhasil diperbarui.");
        router.refresh();
      }
    } finally {
      saveLockRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mt-5 border-t border-border pt-5">
      <div className="rounded-lg border border-border bg-background-alt/50 p-3.5">
        <label className="text-xs font-semibold text-foreground" htmlFor="application-status">
          Perbarui status
        </label>
        <p className="mt-1 text-xs leading-5 text-muted">Status ini akan terlihat oleh peserta.</p>
        <div className="mt-3 space-y-2.5">
          <select
            id="application-status"
            value={status}
            disabled={saving || isFinalStatus}
            onChange={(event) => {
              setStatus(event.target.value as ApplicationStatus);
              setError("");
              setMessage("");
            }}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {status === "accepted" && (
            <div className="relative space-y-1.5">
              <label className="block text-xs font-semibold text-foreground" htmlFor="accepted-major">
                Jurusan diterima <span className="text-danger-600">*</span>
              </label>
              <div className="relative">
                <input
                  ref={inputRef}
                  id="accepted-major"
                  type="text"
                  required
                  disabled={saving || isFinalStatus}
                  value={acceptedMajor}
                  onFocus={() => setSuggestionsOpen(true)}
                  onBlur={() => setSuggestionsOpen(false)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setSuggestionsOpen(false);
                  }}
                  onChange={(event) => {
                    setAcceptedMajor(event.target.value);
                    setSuggestionsOpen(true);
                    if (error) setError("");
                  }}
                  placeholder="Pilih atau ketik jurusan diterima"
                  autoComplete="off"
                  className={cn(
                    "h-10 w-full rounded-lg border bg-surface px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground",
                    uniqueMajors.length > 0 && "pr-9",
                    error
                      ? "border-danger-500 focus:border-danger-500 focus:ring-2 focus:ring-danger-500/20"
                      : "border-border hover:border-primary-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                  )}
                />
                {uniqueMajors.length > 0 && (
                  <button
                    type="button"
                    disabled={saving || isFinalStatus}
                    aria-label="Tampilkan daftar jurusan"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setSuggestionsOpen((prev) => !prev);
                      inputRef.current?.focus();
                    }}
                    className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-muted transition-colors hover:bg-background-alt hover:text-foreground"
                  >
                    <ChevronDown
                      className={cn("h-4 w-4 transition-transform", suggestionsOpen && "rotate-180")}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
              {suggestionsOpen && filteredMajors.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Saran jurusan diterima"
                  className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-dropdown"
                >
                  {filteredMajors.map((major) => {
                    const selected = major.toLowerCase() === acceptedMajor.trim().toLowerCase();
                    return (
                      <li key={major} role="option" aria-selected={selected}>
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setAcceptedMajor(major);
                            setSuggestionsOpen(false);
                            if (error) setError("");
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                            selected
                              ? "bg-primary-50 font-semibold text-primary-700"
                              : "text-foreground hover:bg-background-alt"
                          )}
                        >
                          <span className="truncate">{major}</span>
                          {selected && <Check className="h-3.5 w-3.5 shrink-0 text-primary-700" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {error && <p className="text-xs font-medium text-danger-600">{error}</p>}

          <Button
            type="button"
            onClick={save}
            disabled={saving || isFinalStatus || isUnchanged}
            isLoading={saving}
            className="w-full gap-2"
          >
            <Check className="h-4 w-4" />
            {saving ? "Menyimpan..." : isFinalStatus ? "Status akhir tersimpan" : "Simpan status"}
          </Button>
        </div>
        {isFinalStatus && !message && (
          <p className="mt-2 text-xs text-muted">
            Keputusan akhir (Diterima/Ditolak) sudah tersimpan dan terkunci.
          </p>
        )}
        {message && <p className="mt-2 text-xs text-muted">{message}</p>}
      </div>
    </div>
  );
}
