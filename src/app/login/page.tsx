import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LoginRedirect({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  if (next && next.startsWith("/admin")) {
    redirect(`/login/staff?next=${encodeURIComponent(next)}`);
  }
  redirect(next ? `/login/peserta?next=${encodeURIComponent(next)}` : "/login/peserta");
  return null;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mtas-auth">
          <p className="text-sm text-muted">Mengarahkan ke halaman login...</p>
        </main>
      }
    >
      <LoginRedirect searchParams={searchParams} />
    </Suspense>
  );
}
