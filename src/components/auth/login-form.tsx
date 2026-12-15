"use client";

import { FormEvent, useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { AlertCircle, ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  resolveParticipantIdentifier,
  resolveStaffIdentifier,
  verifyParticipantLogin,
  verifyStaffLogin,
} from "@/app/login/actions";

export type LoginRole = "peserta" | "staff";

interface LoginFormProps {
  role: LoginRole;
}

const ROLE_CONFIG = {
  peserta: {
    badge: "Portal peserta",
    titlePrefix: "Masuk ke portal ",
    titleEmphasis: "peserta",
    subtitle: "Pantau status pendaftaran, lengkapi dokumen, dan pilih universitas tujuanmu di Turki.",
    identifierLabel: "Email atau NIK",
    identifierPlaceholder: "nama@email.com atau 16 digit NIK",
    identifierType: "text" as const,
    invalidIdentifierMessage: "Email, NIK, atau password tidak sesuai. Periksa kembali lalu coba lagi.",
    invalidPasswordMessage: "Email, NIK, atau password tidak sesuai. Periksa kembali lalu coba lagi.",
    destination: "/portal" as const,
    note: "Khusus peserta terdaftar Mumtaza Turkiye",
  },
  staff: {
    badge: "Portal internal",
    titlePrefix: "Masuk ke portal ",
    titleEmphasis: "staff",
    subtitle: "Kelola pendaftaran peserta, verifikasi berkas, dan administrasi universitas.",
    identifierLabel: "Email staff",
    identifierPlaceholder: "nama@mumtaza.center",
    identifierType: "email" as const,
    invalidIdentifierMessage: "Email staff atau password tidak sesuai. Periksa kembali lalu coba lagi.",
    invalidPasswordMessage: "Email staff atau password tidak sesuai. Periksa kembali lalu coba lagi.",
    destination: "/admin" as const,
    note: "Akses dibatasi untuk tim internal Mumtaza Center",
  },
};

export function LoginForm({ role }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const identifierId = useId();
  const passwordId = useId();
  const errorId = useId();

  const config = ROLE_CONFIG[role];
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const email =
        role === "staff"
          ? await resolveStaffIdentifier(identifier)
          : await resolveParticipantIdentifier(identifier);

      if (!email) {
        setError(config.invalidIdentifierMessage);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError || !data.user) {
        setError(config.invalidPasswordMessage);
        return;
      }

      const verification =
        role === "staff"
          ? await verifyStaffLogin(data.user.id)
          : await verifyParticipantLogin(data.user.id);

      if (!verification.ok) {
        await supabase.auth.signOut();
        setError(verification.message);
        return;
      }

      // Reset form state before navigating so cached route state stays clean on return.
      setIdentifier("");
      setPassword("");
      setShowPassword(false);
      setError("");
      if (verification.mustChangePassword) {
        router.replace("/ganti-password");
        router.refresh();
        return;
      }

      const next = searchParams.get("next");
      const allowedNext = next && next.startsWith(config.destination) ? next : config.destination;
      router.replace(allowedNext);
      router.refresh();
    } catch {
      setError("Terjadi gangguan saat masuk. Silakan coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mtas-auth">
      <div className="mtas-auth-glow" aria-hidden="true" />
      <div className="mtas-auth-grid" aria-hidden="true" />
      <div className="mtas-auth-content">
        <div className="mtas-auth-heading">
          <div className="mtas-auth-icon">
            <Image src="/logo.png" alt="Mumtaza Turkiye" width={48} height={48} priority />
          </div>
          <span
            className={`mtas-auth-eyebrow ${
              role === "staff" ? "mtas-auth-eyebrow--staff" : "mtas-auth-eyebrow--peserta"
            }`}
          >
            {role === "staff" ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {config.badge}
          </span>
          <h1>
            {config.titlePrefix}
            <em>{config.titleEmphasis}</em>
          </h1>
          <p className="mtas-auth-subtitle">{config.subtitle}</p>
        </div>

        <form onSubmit={submit} className="mtas-auth-card" noValidate>
          <div className="mtas-auth-field">
            <label htmlFor={identifierId}>
              {config.identifierLabel} <span className="mtas-auth-req">(wajib)</span>
            </label>
            <input
              id={identifierId}
              className="mtas-auth-input"
              type={config.identifierType}
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder={config.identifierPlaceholder}
              autoComplete="username"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
            />
          </div>

          <div className="mtas-auth-field">
            <label htmlFor={passwordId}>
              Password <span className="mtas-auth-req">(wajib)</span>
            </label>
            <div className="mtas-auth-input-wrap">
              <input
                id={passwordId}
                className="mtas-auth-input mtas-auth-input--pw"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan password"
                autoComplete="current-password"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
              />
              <button
                type="button"
                className="mtas-auth-pw-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div id={errorId} className="mtas-auth-error" role="alert" aria-live="polite">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="mtas-auth-submit" disabled={loading || !identifier.trim() || !password}>
            {loading ? "Memproses..." : "Masuk"}
            {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </form>

        <div className="mtas-auth-links">
          {role === "peserta" && (
            <p>
              Belum punya akun? <Link href="/registrasi">Buat akun</Link>
            </p>
          )}
          <p>
            <Link href="/">Kembali ke beranda</Link>
          </p>
        </div>

        <div className="mtas-auth-note">
          {role === "staff" ? (
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{config.note}</span>
        </div>
      </div>
    </main>
  );
}
