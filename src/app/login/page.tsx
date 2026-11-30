"use client";

import { FormEvent, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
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

  return <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10"><div className="w-full max-w-md"><div className="mb-8 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-700 text-white"><LockKeyhole className="h-5 w-5" /></div><p className="mt-5 text-sm font-semibold text-primary-700">MTAS Admin</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">Masuk ke dashboard</h1><p className="mt-2 text-sm text-muted">Gunakan akun staf yang terdaftar untuk melanjutkan.</p></div><form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8"><Input label="Email atau NIK" type="text" required value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="nama@mumtaza.center atau NIK" autoComplete="username" /><Input label="Password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" autoComplete="current-password" error={error} /><Button type="submit" className="w-full" isLoading={loading}>Masuk <ArrowRight className="h-4 w-4" /></Button></form><p className="mt-6 text-center text-sm text-muted"><Link href="/" className="font-medium text-primary-700 hover:underline">Kembali ke website</Link></p><div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted"><Mail className="h-3.5 w-3.5" />Akses dibatasi untuk pengguna terautentikasi</div></div></main>;
}

export default function LoginPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-background"><p className="text-sm text-muted">Memuat halaman login...</p></main>}><LoginForm /></Suspense>;
}
