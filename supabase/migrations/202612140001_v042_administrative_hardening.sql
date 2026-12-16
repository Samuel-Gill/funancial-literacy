begin;
-- Installations using a different pgcrypto schema must adapt this prerequisite before rollout.
create extension if not exists pgcrypto with schema extensions;

-- Operator-only, append-only authorization windows. A later entry supersedes every earlier one.
create table private.admin_mfa_windows (
  sequence_id bigint generated always as identity primary key,
  issuer text not null, expires_at timestamptz, verifier bytea,
  reason text not null check(length(btrim(reason)) between 3 and 160),
  changed_by name not null default session_user,
  changed_at timestamptz not null default clock_timestamp(),
  check ((expires_at is null and verifier is null) or
    (expires_at is not null and isfinite(expires_at) and expires_at > changed_at
     and expires_at <= changed_at + interval '7 days' and verifier is not null and length(verifier)=32)),
  check (issuer ~ '^https://[a-z0-9]{20}[.]supabase[.]co/auth/v1$'
         or issuer in ('http://127.0.0.1:54321/auth/v1','http://localhost:54321/auth/v1'))
);
alter table private.admin_mfa_windows enable row level security;
revoke all on private.admin_mfa_windows from public,anon,authenticated,service_role;

-- Only a server in the approved project can sign the actor, expiration and current minute.
-- PostgREST receives a short-lived proof, never a database key. Missing values fail closed.
create function private.admin_relaxed_until() returns timestamptz
language plpgsql stable security definer set search_path='' as $$
declare w private.admin_mfa_windows; proof text; period bigint;
begin
  select * into w from private.admin_mfa_windows order by sequence_id desc limit 1;
  if not found or w.expires_at is null or w.expires_at<=statement_timestamp()
     or auth.uid() is null or w.issuer is distinct from (auth.jwt()->>'iss')
     or coalesce(auth.jwt()->>'aal','') not in ('aal1','aal2') then return null; end if;
  proof := nullif(current_setting('request.headers',true),'')::jsonb->>'x-fl-staging-proof';
  if proof is null or length(proof)<>64 then return null; end if;
  period := floor(extract(epoch from statement_timestamp())/60)::bigint;
  if exists(select 1 from generate_series(period-1,period) n where
       proof = encode(extensions.hmac(convert_to(w.issuer||'|'||auth.uid()::text||'|'||
       floor(extract(epoch from w.expires_at))::bigint::text||'|'||n::text,'UTF8'),w.verifier,'sha256'),'hex'))
  then return w.expires_at; end if;
  return null;
end $$;

create function private.admin_verified() returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(auth.jwt()->>'aal','')='aal2' and exists (
    select 1 from auth.mfa_factors f where f.user_id=auth.uid() and f.status='verified')
$$;

create or replace function private.admin_actor(mid uuid) returns public.memberships
language plpgsql stable security definer set search_path='' as $$
declare a public.memberships;
begin
  select m.* into a from public.memberships m join public.tenants t on t.id=m.tenant_id and t.active
  join public.organizations o on o.tenant_id=m.tenant_id and o.id=m.organization_id
  join auth.users u on u.id=m.user_id and u.deleted_at is null
   and (u.banned_until is null or u.banned_until<=statement_timestamp())
  where m.id=mid and m.user_id=auth.uid() and m.active and
    ((m.role='school_admin' and o.kind='school') or
     (m.role='district_admin' and o.kind='district') or m.role='platform_admin');
  if not found then raise exception 'Not authorized' using errcode='42501'; end if;
  if not private.admin_verified() and private.admin_relaxed_until() is null then
    raise exception 'MFA required' using errcode='42501';
  end if;
  return a;
end $$;

create function private.lock_admin(mid uuid) returns public.memberships
language plpgsql security definer set search_path='' as $$
declare a public.memberships;
begin
  a:=private.admin_actor(mid);
  perform pg_advisory_xact_lock(hashtextextended(a.tenant_id::text,0));
  perform 1 from public.tenants where id=a.tenant_id and active for share;
  perform 1 from public.memberships where id=mid and active for share;
  return private.admin_actor(mid);
end $$;

-- The only pre-verification directory is the caller's own active workspace list.
create function public.my_workspaces() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',m.id,'role',m.role,'tenant_id',m.tenant_id,'tenants',jsonb_build_object('name',t.name),
    'organization_id',o.id,'organization',o.name,'parent',p.name,
    'verified',case when m.role in ('platform_admin','district_admin','school_admin')
       then private.admin_verified() else false end,
    'relaxed_until',case when m.role in ('platform_admin','district_admin','school_admin')
       then private.admin_relaxed_until() end
  ) order by t.name,o.name,m.role,m.id),'[]'::jsonb)
  from public.memberships m join public.tenants t on t.id=m.tenant_id and t.active
  join public.organizations o on o.id=m.organization_id and o.tenant_id=t.id
  left join public.organizations p on p.id=o.parent_id and p.tenant_id=t.id
  join auth.users u on u.id=m.user_id and u.deleted_at is null
   and (u.banned_until is null or u.banned_until<=statement_timestamp())
  where m.user_id=auth.uid() and m.active
    and (m.role<>'school_admin' or o.kind='school') and (m.role<>'district_admin' or o.kind='district')
$$;

alter table public.memberships add column revision integer not null default 1;
create function private.membership_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.active and not new.active and old.role in ('school_admin','district_admin','platform_admin')
     and not exists(select 1 from public.memberships m
       join auth.users u on u.id=m.user_id and u.email_confirmed_at is not null
        and u.deleted_at is null and (u.banned_until is null or u.banned_until<=statement_timestamp())
       where m.tenant_id=old.tenant_id and m.organization_id=old.organization_id
       and m.role=old.role and m.active and m.id<>old.id) then
    raise exception 'Keep an active administrator' using errcode='FL001';
  end if;
  new.revision:=old.revision+1;
  return new;
end $$;
create trigger membership_guard before update on public.memberships
for each row execute function private.membership_guard();

create table private.profile_changes (
  event_id uuid primary key references public.audit_events(id),
  tenant_id uuid not null, membership_id uuid not null, actor_membership uuid not null,
  reason text not null check (length(btrim(reason)) between 3 and 200),
  previous_values jsonb not null, new_values jsonb not null,
  foreign key(tenant_id,membership_id) references public.memberships(tenant_id,id),
  foreign key(tenant_id,actor_membership) references public.memberships(tenant_id,id)
);
alter table private.profile_changes enable row level security;
revoke all on private.profile_changes from public,anon,authenticated,service_role;
create index profile_changes_subject on private.profile_changes(tenant_id,membership_id);
create index admin_audit_lookup on public.audit_events(tenant_id,created_at desc,id)
  where action like 'admin.%';
create index admin_audit_target on public.audit_events(tenant_id,target_id,created_at desc);
create index admin_enrollment_scope on public.enrollments(tenant_id,school_id,class_id,grade) where active;

-- Reject an in-flight class snapshot if a change to enrollment won the tenant lock.
create function private.check_assignment_recipient() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock_shared(hashtextextended(new.tenant_id::text,0));
  if not exists(select 1 from private.assignments a
      join public.memberships m on m.tenant_id=a.tenant_id and m.id=a.teacher_id and m.active
      where a.id=new.assignment_id and a.tenant_id=new.tenant_id and m.role='teacher'
        and m.organization_id=a.class_id and auth.uid()=m.user_id and private.has_tenant(m.tenant_id)
        and private.assignment_eligible(a.tenant_id,new.student_id,a.class_id)) then
    raise exception 'Enrollment changed' using errcode='42501';
  end if;
  return new;
end $$;
create trigger check_assignment_recipient before insert on private.assignment_recipients
for each row execute function private.check_assignment_recipient();

-- This view is a private projection for the scoped RPCs. Never grant API roles SELECT.
create view private.admin_people as
select m.tenant_id,m.id,m.role,m.active,m.organization_id,m.revision,
       o.name as organization_name, s.name as school_name,s.id as school_id,
       coalesce(lp.display_name,n.display_name,initcap(replace(m.role,'_',' '))) as display_name,
       u.email::text as email, u.email_confirmed_at is not null as confirmed,
       e.grade,e.term,e.id as enrollment_id,e.class_id
from public.memberships m
join auth.users u on u.id=m.user_id
join public.organizations o on o.id=m.organization_id and o.tenant_id=m.tenant_id
join public.organizations s on s.tenant_id=m.tenant_id and s.kind='school'
 and s.id=case when o.kind='class' then o.parent_id else o.id end
left join private.admin_member_names n on n.tenant_id=m.tenant_id and n.membership_id=m.id
left join public.learner_profiles lp on lp.tenant_id=m.tenant_id and lp.student_membership_id=m.id
left join public.enrollments e on e.tenant_id=m.tenant_id and e.student_membership_id=m.id
 and e.active and e.school_id=s.id and e.class_id=m.organization_id;
revoke all on private.admin_people from public,anon,authenticated,service_role;

create function private.profile_snapshot(mid uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('name',p.display_name,'grade',p.grade,'term',p.term,'class',p.organization_name,
         'organization_id',p.organization_id,'school_id',p.school_id,'enrollment_id',p.enrollment_id)
  from private.admin_people p where p.id=mid
$$;

create function public.admin_edit_profile(p_membership uuid,p_target uuid,p_revision integer,
  p_name text,p_grade integer,p_term text,p_class uuid,p_move boolean,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare a public.memberships; t public.memberships; e public.enrollments; prior jsonb; event uuid;
begin
  a:=private.lock_admin(p_membership);
  select * into t from public.memberships where id=p_target and tenant_id=a.tenant_id for update;
  if not found or t.user_id=a.user_id or not private.admin_can_manage(a,t.role,t.organization_id)
    then raise exception 'Not authorized' using errcode='42501'; end if;
  if t.revision is distinct from p_revision then raise exception 'Stale form' using errcode='FL002'; end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 120 or p_move is null
     or p_reason is null or length(btrim(p_reason)) not between 3 and 200 then
    raise exception 'Invalid change' using errcode='22023';
  end if;
  prior:=private.profile_snapshot(t.id);
  if t.role='student' then
    select * into e from public.enrollments where tenant_id=t.tenant_id and student_membership_id=t.id
       and active and class_id=t.organization_id for update;
    if not found or p_grade is null or p_grade not between 1 and 5 or p_term is null
        or length(btrim(p_term)) not between 1 and 80 or p_class is null
        or not private.admin_can_manage(a,'student',p_class)
        or not exists(select 1 from public.organizations o where o.tenant_id=t.tenant_id
              and o.id=p_class and o.parent_id=e.school_id and o.kind='class')
        or p_move is distinct from (p_class<>e.class_id) then
       raise exception 'Invalid enrollment or destination' using errcode='22023';
    end if;
    if p_move and (e.grade<>p_grade or e.term<>btrim(p_term) or not t.active) then
      raise exception 'Separate transfer from correction' using errcode='FL003';
    end if;
    if (p_move or (e.grade=1 and p_grade<>1)) and exists (
      select 1 from private.assignment_recipients r where r.tenant_id=t.tenant_id
        and r.student_id=t.id and r.status<>'reviewed') then
      raise exception 'Finish open assignments first' using errcode='FL004';
    end if;
    update public.enrollments set class_id=p_class,grade=p_grade,term=btrim(p_term) where id=e.id;
    insert into public.learner_profiles(tenant_id,student_membership_id,display_name)
      values(t.tenant_id,t.id,btrim(p_name))
      on conflict(tenant_id,student_membership_id) do update set display_name=excluded.display_name;
  elsif p_grade is not null or p_term is not null or p_class is not null or p_move then
    raise exception 'Student fields only' using errcode='22023';
  end if;
  insert into private.admin_member_names values(t.tenant_id,t.id,btrim(p_name))
    on conflict(tenant_id,membership_id) do update set display_name=excluded.display_name;
  update public.memberships set organization_id=coalesce(p_class,t.organization_id) where id=t.id;
  insert into public.audit_events(tenant_id,actor,action,target_id)
    values(t.tenant_id,auth.uid(),case when p_move then 'admin.class.transfer' else 'admin.profile.correct' end,t.id)
    returning id into event;
  insert into private.profile_changes values(event,t.tenant_id,t.id,a.id,btrim(p_reason),prior,private.profile_snapshot(t.id));
end $$;

-- An additional role always starts from a currently manageable, confirmed adult.
-- Identity merging, student role conversion and promotions of the caller are excluded.
create function public.admin_add_role(p_membership uuid,p_target uuid,p_role text,p_org uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare a public.memberships; t public.memberships; mid uuid;
begin
  a:=private.lock_admin(p_membership);
  select m.* into t from public.memberships m join auth.users u on u.id=m.user_id
    where m.tenant_id=a.tenant_id and m.id=p_target and m.active and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until<=now()) and u.deleted_at is null for update of m;
  if not found or t.user_id=a.user_id or t.role not in ('teacher','parent','school_admin')
     or p_role is null or p_role not in ('teacher','parent','school_admin')
     or not private.admin_can_manage(a,t.role,t.organization_id)
     or not private.admin_can_manage(a,p_role,p_org)
     or exists(select 1 from public.memberships m where m.user_id=t.user_id
         and m.role in ('student','platform_admin','platform_support','district_admin')) then
    raise exception 'Not authorized' using errcode='42501';
  end if;
  insert into public.memberships(tenant_id,user_id,organization_id,role)
    values(a.tenant_id,t.user_id,p_org,p_role) returning id into mid;
  insert into private.admin_member_names
    select a.tenant_id,mid,p.display_name from private.admin_people p where p.id=t.id;
  perform private.admin_audit(a.tenant_id,'admin.role.add',mid);
  return mid;
end $$;

-- Scope all relationship mutations, including direct RPC calls using a second role of the caller.
create function private.check_guardian_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.authorized and exists(select 1 from public.memberships m where m.user_id=auth.uid()
     and m.id in (new.guardian_membership_id,new.student_membership_id)) then
    raise exception 'Independent authorization required' using errcode='42501';
  end if;
  return new;
end $$;
create trigger independent_guardian before insert or update on public.guardian_links
for each row execute function private.check_guardian_change();

-- v0.4 logs explicit authorizations against the student. Keep a second, scoped
-- record for the guardian, including links invalidated by deactivation.
create function private.log_guardian_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is not null and (tg_op='INSERT' or new.authorized is distinct from old.authorized) then
    perform private.admin_audit(new.tenant_id,
      case when new.authorized then 'admin.family.authorize' else 'admin.family.revoke' end,
      new.guardian_membership_id);
  end if;
  return new;
end $$;
create trigger guardian_history after insert or update of authorized on public.guardian_links
for each row execute function private.log_guardian_change();

-- Per-actor and per-subject throttles also cover failures and retries across server instances.
create table private.account_attempts(
  actor uuid not null references auth.users(id), subject bytea not null, at_time timestamptz not null default now()
);
alter table private.account_attempts enable row level security;
revoke all on private.account_attempts from public,anon,authenticated,service_role;
create index account_attempts_actor on private.account_attempts(actor,at_time);
create index account_attempts_subject on private.account_attempts(subject,at_time);
create function private.account_limit(subject_hash bytea) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
  perform pg_advisory_xact_lock(hashtextextended(encode(subject_hash,'hex'),2));
  if (select count(*) from private.account_attempts where actor=auth.uid() and at_time>now()-interval '10 minutes')>=30
    or (select count(*) from private.account_attempts where subject=subject_hash and at_time>now()-interval '10 minutes')>=5 then
    raise exception 'Please wait' using errcode='FL005';
  end if;
  insert into private.account_attempts values(auth.uid(),subject_hash,now());
end $$;

create table private.account_requests(
  id uuid primary key, tenant_id uuid not null, actor_membership uuid not null,
  payload jsonb not null, email_digest bytea not null, created_at timestamptz not null default now(),
  initial_mail_at timestamptz, completed_membership uuid unique references public.memberships(id),
  foreign key(tenant_id,actor_membership) references public.memberships(tenant_id,id)
);
alter table private.account_requests enable row level security;
revoke all on private.account_requests from public,anon,authenticated,service_role;
create index account_request_actor on private.account_requests(tenant_id,actor_membership,created_at);
-- A pending, unassigned account belongs only to its immutable server-created request.
-- Legacy CSV and bootstrap RPCs must never claim it, even after mailbox confirmation.
create or replace function private.admin_unassigned_identity(uid uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null
    and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
    and (u.raw_app_meta_data->>'fl_request') is null for update;
  if not found or exists(select 1 from public.memberships m where m.user_id=uid) then
    raise exception 'Identity not eligible for new membership' using errcode='22023';
  end if;
end $$;

create function private.check_account(a public.memberships, payload jsonb) returns void
language plpgsql stable security definer set search_path='' as $$
declare r text:=payload->>'role'; oid uuid:=(payload->>'organization')::uuid;
  school uuid:=(payload->>'school')::uuid; guardian uuid:=(payload->>'guardian')::uuid;
begin
  if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>3000
    or coalesce(length(btrim(payload->>'name')),0) not between 1 and 120
    or (payload - array['role','name','organization','school','guardian','grade','term','district'])<>'{}'::jsonb
    or r is null then raise exception 'Invalid account' using errcode='22023'; end if;
  if a.role='platform_admin' then
    if r<>'district_admin' or coalesce(length(btrim(payload->>'district')),0) not between 1 and 150
       or oid is not null or school is not null then raise exception 'Not authorized' using errcode='42501'; end if;
  elsif not private.admin_can_manage(a,r,oid) or school is null or not exists(
     select 1 from public.organizations o where o.tenant_id=a.tenant_id and o.id=oid
      and case when o.kind='class' then o.parent_id else o.id end=school) then
    raise exception 'Not authorized' using errcode='42501';
  end if;
  if r='student' then
    if coalesce(payload->>'grade','') !~ '^[1-5]$' or coalesce(length(btrim(payload->>'term')),0) not between 1 and 80
       then raise exception 'Invalid grade or term' using errcode='22023'; end if;
    if guardian is not null and not exists(select 1 from public.memberships g where g.id=guardian
       and g.role='parent' and g.tenant_id=a.tenant_id and g.organization_id=school and g.active and g.user_id<>a.user_id)
       then raise exception 'Invalid guardian' using errcode='42501'; end if;
  elsif guardian is not null or payload->>'grade' is not null or payload->>'term' is not null then
    raise exception 'Student fields only' using errcode='22023';
  end if;
end $$;

-- Returns 'create', 'resume' or 'complete'. Recovery never looks up an identity by email alone.
create function public.admin_prepare_account(p_membership uuid,p_id uuid,p_email text,p_payload jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare a public.memberships; req private.account_requests; digest bytea;
begin
  a:=private.lock_admin(p_membership);
  if p_id is null or p_email is null or length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     then raise exception 'Invalid request' using errcode='22023'; end if;
  perform private.check_account(a,p_payload);
  digest:=sha256(convert_to(lower(p_email),'UTF8'));
  select * into req from private.account_requests where id=p_id;
  if found then
    if req.tenant_id<>a.tenant_id or req.actor_membership<>a.id or req.payload<>p_payload or req.email_digest<>digest
       then raise exception 'Request conflict' using errcode='FL006'; end if;
    if req.completed_membership is not null then return 'complete'; end if;
    if req.created_at<now()-interval '24 hours' then raise exception 'Operator review required' using errcode='FL006'; end if;
  else
    insert into private.account_requests(id,tenant_id,actor_membership,payload,email_digest)
      values(p_id,a.tenant_id,a.id,p_payload,digest);
  end if;
  perform private.account_limit(digest);
  perform private.admin_audit(a.tenant_id,'admin.account.request',p_id);
  if exists(select 1 from auth.users u where lower(u.email)=lower(p_email)
    and u.raw_app_meta_data->>'fl_request'=p_id::text) then return 'resume'; end if;
  return 'create';
end $$;

create function public.admin_finish_account(p_membership uuid,p_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.memberships; req private.account_requests; uid uuid; mid uuid; tid uuid; oid uuid;
  payload jsonb; r text; label text;
begin
  a:=private.lock_admin(p_membership);
  select * into req from private.account_requests where id=p_id and tenant_id=a.tenant_id and actor_membership=a.id for update;
  if not found then raise exception 'Not authorized' using errcode='42501'; end if;
  if req.completed_membership is not null then return req.completed_membership; end if;
  if req.created_at<now()-interval '24 hours' then raise exception 'Expired request' using errcode='FL006'; end if;
  payload:=req.payload;
  perform private.check_account(a,payload);
  select u.id into uid from auth.users u where u.raw_app_meta_data->>'fl_request'=req.id::text
     and sha256(convert_to(lower(u.email),'UTF8'))=req.email_digest and u.deleted_at is null
     and (u.banned_until is null or u.banned_until<=now()) for update;
  if not found or exists(select 1 from public.memberships m where m.user_id=uid)
     then raise exception 'Unable to reconcile' using errcode='FL006'; end if;
  r:=payload->>'role'; label:=btrim(payload->>'name');
  if a.role='platform_admin' then
    insert into public.tenants(name) values(btrim(payload->>'district')) returning id into tid;
    insert into public.organizations(tenant_id,kind,name) values(tid,'district',btrim(payload->>'district')) returning id into oid;
    perform private.admin_audit(tid,'admin.tenant.create',tid);
  else
    tid:=a.tenant_id; oid:=(payload->>'organization')::uuid;
  end if;
  insert into public.memberships(tenant_id,user_id,organization_id,role) values(tid,uid,oid,r) returning id into mid;
  insert into private.admin_member_names values(tid,mid,label);
  if r='student' then
    insert into public.enrollments(tenant_id,student_membership_id,school_id,class_id,grade,term)
       values(tid,mid,(payload->>'school')::uuid,oid,(payload->>'grade')::integer,btrim(payload->>'term'));
    insert into public.learner_profiles(tenant_id,student_membership_id,display_name) values(tid,mid,label);
    if payload->>'guardian' is not null then
      perform public.admin_guardian_link(a.id,(payload->>'guardian')::uuid,mid,true);
    end if;
  end if;
  perform private.admin_audit(tid,'admin.membership.create',mid);
  update private.account_requests set completed_membership=mid where id=req.id;
  perform private.admin_audit(a.tenant_id,'admin.account.provisioned',req.id);
  return mid;
end $$;

-- Only an email to the verified destination on file. No role can choose a different address
-- or view an activation token. Shared users are handled by central recovery.
create function public.admin_request_mail(p_membership uuid,p_target uuid,p_initial boolean default false) returns text
language plpgsql security definer set search_path='' as $$
declare a public.memberships; t public.memberships; address text;
begin
  a:=private.lock_admin(p_membership);
  select * into t from public.memberships m where m.id=p_target and m.active for share;
  if not found or t.user_id=a.user_id or not (
      (t.tenant_id=a.tenant_id and private.admin_can_manage(a,t.role,t.organization_id))
      or (a.role='platform_admin' and t.role='district_admin' and exists (
        select 1 from private.account_requests q where q.actor_membership=a.id and q.completed_membership=t.id))
    ) or exists(select 1 from public.memberships other where other.user_id=t.user_id and other.id<>t.id) then
    raise exception 'Central recovery required' using errcode='FL007';
  end if;
  if p_initial then
    update private.account_requests set initial_mail_at=now()
      where completed_membership=t.id and actor_membership=a.id and initial_mail_at is null;
    if not found then return null; end if;
  end if;
  select email into address from auth.users where id=t.user_id and deleted_at is null
    and (banned_until is null or banned_until<=now());
  if address is null then raise exception 'Central recovery required' using errcode='FL007'; end if;
  perform private.account_limit(sha256(convert_to(lower(address),'UTF8')));
  perform private.admin_audit(t.tenant_id,'admin.activation.request',t.id);
  return address;
end $$;

-- Bounded, tenant-scoped read models for navigation, lists, pickers, and detail.
create function public.admin_directory(p_membership uuid,p_view text,p_filter jsonb default '{}')
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a public.memberships; result jsonb; search_text text:=lower(btrim(coalesce(p_filter->>'q','')));
  start_at integer:=coalesce((p_filter->>'offset')::integer,0); targeted uuid:=(p_filter->>'target')::uuid;
  school uuid:=(p_filter->>'school')::uuid; class_filter uuid:=(p_filter->>'class')::uuid;
  grade_filter integer:=(p_filter->>'grade')::integer; status_filter boolean:=(p_filter->>'active')::boolean;
  role_filter text:=p_filter->>'role'; kind_filter text:=p_filter->>'kind';
begin
  a:=private.admin_actor(p_membership);
  if jsonb_typeof(p_filter) is distinct from 'object' or octet_length(p_filter::text)>10000
     or length(search_text)>254 or start_at not between 0 and 100000 then
    raise exception 'Invalid page' using errcode='22023'; end if;

  if p_view='requests' then
    select jsonb_agg(to_jsonb(r)) into result from (
       select q.id,q.created_at,q.payload,q.completed_membership as target,
         q.created_at<now()-interval '24 hours' as expired
       from private.account_requests q where q.tenant_id=a.tenant_id and q.actor_membership=a.id
         and (q.completed_membership is null or a.role='platform_admin')
         and (targeted is null or q.id=targeted)
         order by q.created_at desc,q.id limit 26 offset start_at) r;
  elsif a.role='platform_admin' then
    raise exception 'Not authorized' using errcode='42501';
  elsif p_view='overview' then
    select jsonb_build_object('users',count(*),'active',count(*) filter(where m.active),
      'students',count(*) filter(where m.active and m.role='student'),
      'teachers',count(*) filter(where m.active and m.role='teacher'),
      'classes',(select count(*) from public.organizations o where o.tenant_id=a.tenant_id and o.kind='class' and private.admin_scope(a,o.id)),
      'schools',(select count(*) from public.organizations o where o.tenant_id=a.tenant_id and o.kind='school' and private.admin_scope(a,o.id))
    ) into result from public.memberships m where m.tenant_id=a.tenant_id and private.admin_can_manage(a,m.role,m.organization_id);
  elsif p_view='users' then
    select jsonb_agg(to_jsonb(r)) into result from (
      select p.*,u.user_id=a.user_id as self,
        exists(select 1 from public.memberships other where other.user_id=u.user_id and other.id<>u.id) as central_recovery
      from private.admin_people p join public.memberships u on u.id=p.id
      where p.tenant_id=a.tenant_id and private.admin_can_manage(a,p.role,p.organization_id)
      and (targeted is null or p.id=targeted)
      and (search_text='' or strpos(lower(p.display_name),search_text)>0 or strpos(lower(p.email),search_text)>0)
      and (role_filter is null or p.role=role_filter) and (status_filter is null or p.active=status_filter)
      and (school is null or p.school_id=school) and (class_filter is null or p.organization_id=class_filter)
      and (grade_filter is null or p.grade=grade_filter)
      order by lower(p.display_name),p.id limit 26 offset start_at) r;
  elsif p_view='organizations' then
    select jsonb_agg(to_jsonb(r)) into result from (
      select o.id,o.name,o.kind,o.parent_id,
        case when private.admin_scope(a,parent.id) then parent.name end as parent_name
      from public.organizations o left join public.organizations parent on parent.tenant_id=o.tenant_id and parent.id=o.parent_id
      where o.tenant_id=a.tenant_id and private.admin_scope(a,o.id)
       and (targeted is null or o.id=targeted)
       and (not (p_filter?'ids') or (p_filter->'ids') ? o.id::text)
       and (kind_filter is null or o.kind=kind_filter)
       and (school is null or o.parent_id=school)
       and (search_text='' or strpos(lower(o.name),search_text)>0)
      order by o.kind,lower(o.name),o.id limit (case when p_filter?'ids' then 100 else 26 end) offset start_at) r;
  elsif p_view='guardians' then
    select jsonb_agg(to_jsonb(r)) into result from (
      select g.guardian_membership_id,g.student_membership_id,g.authorized,
         pm.display_name as guardian,st.display_name as student,st.organization_name,pm.school_name
      from public.guardian_links g join private.admin_people pm on pm.id=g.guardian_membership_id and pm.tenant_id=g.tenant_id
        join private.admin_people st on st.id=g.student_membership_id and st.tenant_id=g.tenant_id
      where g.tenant_id=a.tenant_id and private.admin_can_manage(a,pm.role,pm.organization_id)
        and private.admin_can_manage(a,st.role,st.organization_id)
        and (targeted is null or targeted in (pm.id,st.id))
        and (search_text='' or strpos(lower(pm.display_name),search_text)>0 or strpos(lower(st.display_name),search_text)>0)
      order by g.authorized desc,lower(pm.display_name),pm.id,st.id limit 26 offset start_at) r;
  elsif p_view='audit' then
    -- Scope events on narrow keys before resolving display names and change snapshots.
    -- This prevents a many-table directory join from repeating scope checks per event.
    with permitted as materialized (
      select e.id,e.action,e.actor,e.created_at,e.target_id,m.id as person_id,m.role,
             o.name as org_name,q.payload->>'name' as request_name
      from public.audit_events e
      left join public.memberships m on m.id=e.target_id and m.tenant_id=e.tenant_id
        and e.action not in ('admin.organization.create','admin.account.request','admin.account.provisioned')
      left join public.organizations o on o.id=e.target_id and o.tenant_id=e.tenant_id
        and e.action='admin.organization.create'
      left join private.account_requests q on q.id=e.target_id and q.actor_membership=a.id
        and q.tenant_id=e.tenant_id and e.action in ('admin.account.request','admin.account.provisioned')
      where e.tenant_id=a.tenant_id and e.action like 'admin.%'
        and (targeted is null or m.id=targeted)
        and case when m.id is not null then private.admin_can_manage(a,m.role,m.organization_id)
                 when o.id is not null then private.admin_scope(a,o.id)
                 else q.id is not null end
      order by e.created_at desc,e.id limit 26 offset start_at
    )
    select jsonb_agg(to_jsonb(r) order by r.created_at desc,r.id) into result from (
      select e.id,e.action,e.created_at,coalesce(lp.display_name,np.display_name,e.org_name,e.request_name,
         initcap(replace(e.role,'_',' '))) as subject,
        case when e.actor=a.user_id then 'You' else coalesce((
          select n.display_name from public.memberships am join private.admin_member_names n on n.membership_id=am.id
          where am.user_id=e.actor and am.tenant_id=a.tenant_id and private.admin_scope(a,am.organization_id)
            and am.role in ('district_admin','school_admin') order by am.id limit 1),'Administrator') end as actor,
        h.reason,h.previous_values,h.new_values
      from permitted e
      left join private.admin_member_names np on np.tenant_id=a.tenant_id and np.membership_id=e.person_id
      left join public.learner_profiles lp on lp.tenant_id=a.tenant_id and lp.student_membership_id=e.person_id
      left join private.profile_changes h on h.event_id=e.id and h.tenant_id=a.tenant_id and h.membership_id=e.person_id
    ) r;
  else raise exception 'Invalid view' using errcode='22023';
  end if;
  return coalesce(result,'[]'::jsonb);
end $$;

revoke all on function private.admin_relaxed_until(),private.admin_verified(),private.admin_actor(uuid),
  private.lock_admin(uuid),private.membership_guard(),private.check_assignment_recipient(),
  private.profile_snapshot(uuid),private.check_guardian_change(),private.log_guardian_change(),private.account_limit(bytea),
  private.admin_unassigned_identity(uuid),private.check_account(public.memberships,jsonb)
  from public,anon,authenticated,service_role;
revoke all on function public.my_workspaces(),public.admin_directory(uuid,text,jsonb),
  public.admin_edit_profile(uuid,uuid,integer,text,integer,text,uuid,boolean,text),
  public.admin_add_role(uuid,uuid,text,uuid),public.admin_prepare_account(uuid,uuid,text,jsonb),
  public.admin_finish_account(uuid,uuid),public.admin_request_mail(uuid,uuid,boolean)
  from public,anon,authenticated,service_role;
grant execute on function public.my_workspaces(),public.admin_directory(uuid,text,jsonb),
  public.admin_edit_profile(uuid,uuid,integer,text,integer,text,uuid,boolean,text),
  public.admin_add_role(uuid,uuid,text,uuid),public.admin_prepare_account(uuid,uuid,text,jsonb),
  public.admin_finish_account(uuid,uuid),public.admin_request_mail(uuid,uuid,boolean)
  to authenticated;
commit;
