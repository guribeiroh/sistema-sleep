"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { useAuth } from "@/hooks/useAuth";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/auth/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#eaf1ff] via-white to-[#f7f7fb]">
        <div className="space-y-4 text-center">
          <div className="mx-auto h-14 w-14 animate-spin rounded-[32px] border-[3px] border-white/80 border-t-[#0A84FF] shadow-[0_15px_45px_rgba(10,132,255,0.25)]" />
          <p className="text-sm font-medium text-slate-500">Carregando ambiente seguro…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-gradient-to-br from-[#f5f5f7] via-[#eef2ff] to-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(147,197,253,0.35),_transparent_55%)]"
      />

      <Sidebar />

      <div className="relative z-10 flex w-full flex-1 flex-col transition-all duration-300 lg:ml-72">
        <Header />
        <main className="flex-1 overflow-y-auto px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 pb-10">{children}</div>
        </main>
      </div>
    </div>
  );
}

