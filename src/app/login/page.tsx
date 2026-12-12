"use client";

import { FormEvent, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { checkMustChangePassword, getLoginDestination, resolveLoginIdentifier } from "./actions";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    let navigating = false;
    try {
      const email = await resolveLoginIdentifier(identifier);
      if (!email) {
        setError("Email/NIK atau password tidak valid.");
        return;
      }
      const supabase = getSupabaseBrowserClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError("Email atau password tidak valid.");
        return;
      }

      const mustChange = await checkMustChangePassword(data.user.id);
      navigating = true;
      if (mustChange) {
        router.replace("/ganti-password");
        router.refresh();
        return;
      }

      const next = searchParams.get("next");
      const destination = await getLoginDestination(data.user.id);
      router.replace(next?.startsWith("/") && next.startsWith(destination === "/admin" ? "/admin" : "/portal") ? next : destination);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat masuk. Silakan coba lagi.");
    } finally {
      if (!navigating) setLoading(false);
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
          <p className="mtas-auth-eyebrow">Area terproteksi</p>
          <h1>Masuk ke portal</h1>
        </div>
        <form onSubmit={submit} className="mtas-auth-card">
          <Input
            label="Email atau NIK"
            type="text"
            required
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="nama@mumtaza.center atau NIK"
            autoComplete="username"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Masukkan password"
            autoComplete="current-password"
            error={error}
          />
          <Button type="submit" className="mtas-auth-submit" isLoading={loading}>
            Masuk <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
        <p className="mtas-auth-back">
          <Link href="/">Kembali ke website</Link>
        </p>
        <div className="mtas-auth-note">
          <Mail className="h-3.5 w-3.5" />
          Akses dibatasi untuk pengguna terautentikasi
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mtas-auth">
          <p className="text-sm text-muted">Memuat halaman login...</p>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
