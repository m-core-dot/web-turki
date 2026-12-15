import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk Peserta",
  description: "Masuk ke portal peserta Mumtaza Turkey Admission System.",
};

export default function ParticipantLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mtas-auth">
          <p className="text-sm text-muted">Memuat halaman login peserta...</p>
        </main>
      }
    >
      <LoginForm role="peserta" />
    </Suspense>
  );
}
