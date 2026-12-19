-- Clients only need to read and create their own RFP rows through RLS.
-- Document processing, deletion, questions, answers, and drafts go through
-- authenticated service-role API routes that verify ownership first.
revoke update, delete on table public.rfps from anon, authenticated;
drop policy if exists "Users can update their own RFPs" on public.rfps;
drop policy if exists "Users can delete their own RFPs" on public.rfps;

-- Questions and answers are accessed only through the API. Deny direct client
-- access with both table privileges and restrictive RLS policies.
revoke all on table public.questions from anon, authenticated;
revoke all on table public.answers from anon, authenticated;

drop policy if exists "Users can read questions of their RFPs" on public.questions;
drop policy if exists "Users can read answers of their RFPs" on public.answers;
drop policy if exists "Deny direct question access to clients" on public.questions;
drop policy if exists "Deny direct answer access to clients" on public.answers;

create policy "Deny direct question access to clients"
  on public.questions
  as restrictive
  for all
  to anon, authenticated
  using (false)
  with check (false);

create policy "Deny direct answer access to clients"
  on public.answers
  as restrictive
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- Agent events are internal telemetry and must not be readable by clients.
revoke all on table public.agent_events from anon, authenticated;

drop policy if exists "Deny direct agent event access to clients" on public.agent_events;

create policy "Deny direct agent event access to clients"
  on public.agent_events
  as restrictive
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- Re-affirm that document chunks are service-role only.
revoke all on table public.document_chunks from anon, authenticated;
