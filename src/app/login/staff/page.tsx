import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk Staff",
  description: "Masuk ke portal admin dan staff Mumtaza Turkey Admission System.",
};

export default function StaffLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mtas-auth">
          <p className="text-sm text-muted">Memuat halaman login staff...</p>
        </main>
      }
    >
      <LoginForm role="staff" />
    </Suspense>
  );
}
