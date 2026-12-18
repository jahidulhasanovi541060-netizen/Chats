-- RandomTalk starter backend (Supabase SQL Editor)
-- Run only in a NEW Supabase project. This is a starter, not a substitute for security review.
create extension if not exists pgcrypto;

create table if not exists public.rt_rooms (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null,
  user_b uuid,
  status text not null default 'waiting' check (status in ('waiting','active','closed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create table if not exists public.rt_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rt_rooms(id) on delete cascade,
  sender_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create table if not exists public.rt_reports (
  id bigint generated always as identity primary key,
  room_id uuid references public.rt_rooms(id) on delete set null,
  reporter_id uuid not null,
  reason text not null,
  details text,
  created_at timestamptz not null default now()
);

alter table public.rt_rooms enable row level security;
alter table public.rt_messages enable row level security;
alter table public.rt_reports enable row level security;

-- Users can read only rooms they belong to.
create policy "room participants can read" on public.rt_rooms for select to authenticated
using (auth.uid() = user_a or auth.uid() = user_b);
create policy "participants read messages" on public.rt_messages for select to authenticated
using (exists(select 1 from public.rt_rooms r where r.id=room_id and (auth.uid()=r.user_a or auth.uid()=r.user_b)));
create policy "participants send messages" on public.rt_messages for insert to authenticated
with check (sender_id=auth.uid() and exists(select 1 from public.rt_rooms r where r.id=room_id and r.status='active' and (auth.uid()=r.user_a or auth.uid()=r.user_b)));
create policy "users submit reports" on public.rt_reports for insert to authenticated
with check (reporter_id=auth.uid() and exists(select 1 from public.rt_rooms r where r.id=room_id and (auth.uid()=r.user_a or auth.uid()=r.user_b)));

-- Match waiting users without exposing another user's identity.
create or replace function public.rt_find_match()
returns table(room_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare v_me uuid := auth.uid(); v_room uuid; v_peer uuid;
begin
  if v_me is null then raise exception 'Sign in required'; end if;
  -- Close stale waiting rooms older than 3 minutes.
  update rt_rooms set status='closed', closed_at=now()
  where status='waiting' and created_at < now() - interval '3 minutes';
  select id, user_a into v_room, v_peer from rt_rooms
    where status='waiting' and user_a <> v_me and user_b is null
    order by created_at limit 1 for update skip locked;
  if v_room is not null then
    update rt_rooms set user_b=v_me,status='active' where id=v_room;
  else
    insert into rt_rooms(user_a) values(v_me) returning id into v_room;
  end if;
  return query select v_room;
end $$;

create or replace function public.rt_leave_room(p_room_id uuid)
returns void language sql security definer set search_path=public
as $$
 update public.rt_rooms set status='closed',closed_at=now()
 where id=p_room_id and (user_a=auth.uid() or user_b=auth.uid());
$$;

grant execute on function public.rt_find_match() to authenticated;
grant execute on function public.rt_leave_room(uuid) to authenticated;
grant usage, select on sequence public.rt_messages_id_seq to authenticated;
grant usage, select on sequence public.rt_reports_id_seq to authenticated;

-- Realtime: add rt_messages to supabase_realtime publication in Dashboard if not already enabled.

revoke all on function public.rt_find_match() from public, anon;
revoke all on function public.rt_leave_room(uuid) from public, anon;
grant execute on function public.rt_find_match() to authenticated;
grant execute on function public.rt_leave_room(uuid) to authenticated;
