import { useText } from "@/lib/i18n";
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Logo } from '@/components/vv/logo';
import { pageHead } from '@/lib/head';

export const Route = createFileRoute('/auth')({ head: pageHead('Sign in', 'Sign in to your private VitaVoice food, exercise and profile records.'), component: AuthPage });
function AuthPage() {
  const tx = useText();
  const navigate = useNavigate();
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => { void supabase.auth.getUser().then(({ data }) => { if (data.user) void navigate({ to: '/dashboard', replace: true }); }); }, [navigate]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const result = signup ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } }) : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) { setMessage(result.error.message); return; }
      if (signup && !result.data.session) { setMessage(tx("Check your email to confirm your account, then sign in.")); return; }
      await navigate({ to: '/dashboard', replace: true });
    } catch { setMessage(tx("Unable to sign in. Please try again.")); }
    finally { setBusy(false); }
  }
  async function social(provider: 'google' | 'lovable') {
    setBusy(true); setMessage('');
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) setMessage(result.error.message);
      else if (!result.redirected) await navigate({ to: '/dashboard', replace: true });
    } catch { setMessage(tx("Unable to sign in. Please try again.")); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-5 py-10">
    <Logo />
    <h1 className="text-2xl font-semibold text-foreground">{signup ? tx("Create your account") : tx("Welcome back")}</h1>
    <div className="space-y-3">
      <Button variant="outline" className="vv-google h-11 w-full gap-2.5" disabled={busy} onClick={() => social('google')}>
        <svg aria-hidden="true" className="size-[18px] shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        {tx("Continue with Google")}
      </Button>
      <Button variant="outline" className="h-11 w-full" disabled={busy} onClick={() => social('lovable')}>{tx("Continue with Lovable")}</Button>
    </div>
    <form onSubmit={submit} className="space-y-4">
      <label className="block space-y-1 text-sm">{tx("Email")}<Input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label className="block space-y-1 text-sm">{tx("Password")}<Input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={6} value={password} onChange={e => setPassword(e.target.value)} required /></label>
      {message && <p role="status" className="text-sm text-foreground">{message}</p>}
      <Button className="h-11 w-full" disabled={busy}>{busy ? tx("Please wait…") : signup ? tx("Create account") : tx("Sign in")}</Button>
    </form>
    <Button variant="ghost" disabled={busy} onClick={() => { setSignup(!signup); setMessage(''); }}>{signup ? tx("Already have an account? Sign in") : tx("New to VitaVoice? Create an account")}</Button>
  </main>;
}