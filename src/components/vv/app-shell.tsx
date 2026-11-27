import { useText } from "@/lib/i18n";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { AnimatePresence, motion } from "framer-motion";
import { Activity, BarChart3, CalendarDays, LayoutDashboard, Settings, Sparkles, Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { useT, type TKey } from "@/lib/i18n";
import { useHydratedState, actions, useCloudStatus, connectCloud, disconnectCloud } from "@/lib/store";
import { LanguageSelector } from "./ui";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { to: "/food", key: "food", icon: Utensils },
  { to: "/exercise", key: "exercise", icon: Activity },
  { to: "/history", key: "history", icon: CalendarDays },
  { to: "/analytics", key: "analytics", icon: BarChart3 },
  { to: "/recommendations", key: "recommendations", icon: Sparkles },
  { to: "/settings", key: "settings", icon: Settings },
] as const satisfies readonly { to: string; key: TKey; icon: unknown }[];

function Avatar({ name }: { name: string }) {
  return <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{(name || "U").slice(0, 1).toUpperCase()}</span>;
}

export function AppShell() {
  const tx = useText();
  const { pathname } = useLocation();
  const { t, lang } = useT();
  const { profile } = useHydratedState();
  const cloud = useCloudStatus();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await queryClient.cancelQueries(); queryClient.clear();
    await supabase.auth.signOut(); disconnectCloud();
    await navigate({ to: '/auth', replace: true });
  }
  const current = NAV.find((n) => pathname.startsWith(n.to)) ?? NAV[0];
  const date = new Date().toLocaleDateString(lang === "ta" ? "ta-IN" : lang === "hi" ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="min-h-screen bg-background" lang={lang}>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="px-6 py-6"><Logo /></div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Main">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={cn("relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-sidebar-accent" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <n.icon className="relative size-[18px]" /><span className="relative">{t(n.key)}</span>
              </Link>
            );
          })}
        </nav>
        <Link to="/settings" className="m-3 flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-muted">
          <Avatar name={profile.name} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{profile.name || tx("Your profile")}</p>
            <p className="text-xs text-muted-foreground">{profile.weightKg ? `${profile.weightKg} kg` : tx("Add your weight")}</p>
          </div>
        </Link>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="min-w-0">
              <div className="lg:hidden"><Logo compact /></div>
              <h1 className="hidden truncate text-xl font-semibold text-foreground lg:block">{t(current.key)}</h1>
              <p className="hidden text-xs text-muted-foreground lg:block">{date}</p>
            </div>
            <div className="flex items-center gap-3">
              <LanguageSelector value={profile.language} onChange={(l) => actions.updateProfile({ language: l })} />
              <Link to="/settings" aria-label={tx("Profile")} className="hidden sm:block"><Avatar name={profile.name} /></Link>
              <Button variant="ghost" size="sm" onClick={signOut}>{tx("Sign out")}</Button>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          <div className="mb-5 lg:hidden">
            <h1 className="text-2xl font-semibold text-foreground">{t(current.key)}</h1>
            <p className="text-xs text-muted-foreground">{date}</p>
          </div>
          {cloud.loading ? <p role="status" className="py-10 text-center text-muted-foreground">{tx("Loading your Cloud records…")}</p> : cloud.error ? <div role="alert" className="space-y-3 py-10 text-center"><p>{tx("Your Cloud records couldn’t load. Your saved data has not been changed.")}</p><Button onClick={async () => { const { data } = await supabase.auth.getUser(); if (data.user) await connectCloud(data.user.id); }}>{tx("Try again")}</Button></div> : <AnimatePresence mode="wait">
            <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur lg:hidden" aria-label="Mobile">
        <div className="mx-auto flex max-w-lg justify-between px-2 pb-[env(safe-area-inset-bottom)]">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} aria-label={t(n.key)} className={cn("flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium", active ? "text-primary" : "text-muted-foreground")}>
                <n.icon className="size-5" /><span className="max-w-full truncate px-0.5">{t(n.key).split(" ")[0]}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PageGrid({ children }: { children: ReactNode }) { return <div className="space-y-6">{children}</div>; }
