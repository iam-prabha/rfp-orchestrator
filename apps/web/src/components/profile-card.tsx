'use client';

import { FormEvent, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase';

const fieldClass =
  'mt-2 h-11 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30';
const readOnlyClass =
  'mt-2 h-11 w-full cursor-not-allowed rounded-md border border-border bg-muted px-3 text-sm text-muted-foreground';

export function ProfileCard({ username, email, displayName }: { username: string; email: string; displayName: string }) {
  const [name, setName] = useState(displayName);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setIsSaving(true);
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const user = data?.user;

    if (!user) {
      setError('Your session has expired. Sign in again to update your profile.');
      setIsSaving(false);
      return;
    }

    const { error: updateError } = await supabase.from('profiles').upsert({
      id: user.id,
      username,
      display_name: name.trim() || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'id' });

    if (updateError) {
      console.error('Profile update failed:', updateError);
      setError('We could not save your profile. Please try again.');
      setIsSaving(false);
      return;
    }

    setName(name.trim());
    setSaved(true);
    setIsSaving(false);
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6 sm:p-8" aria-labelledby="profile-heading">
      <div>
        <h2 id="profile-heading" className="text-[0.9375rem] font-semibold text-ink">
          Account details
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Update your personal details.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-username" className="text-sm font-medium text-foreground">Username</label>
          <input id="profile-username" value={`@${username}`} readOnly className={readOnlyClass} />
          <p className="mt-1.5 text-xs text-muted-foreground">Your unique username cannot be changed.</p>
        </div>

        <div>
          <label htmlFor="profile-email" className="text-sm font-medium text-foreground">Email address</label>
          <input id="profile-email" value={email} readOnly className={readOnlyClass} />
          <p className="mt-1.5 text-xs text-muted-foreground">Your sign-in email is managed by authentication.</p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="display-name" className="text-sm font-medium text-foreground">Display name</label>
          <input
            id="display-name"
            type="text"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="How should we address you?"
            className={fieldClass}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-sm border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm leading-6 text-destructive sm:col-span-2">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            {!isSaving && saved && <Check className="h-4 w-4" />}
            {saved ? 'Saved' : 'Save profile'}
          </Button>
          {saved && <span role="status" className="text-sm text-verified">Changes saved.</span>}
        </div>
      </form>
    </section>
  );
}
