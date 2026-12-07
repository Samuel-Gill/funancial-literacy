begin;
-- Administrative API: no browser table grants. All calls are scoped to an explicit membership and AAL2.
create index if not exists admin_org_parent_idx on public.organizations(tenant_id,parent_id,kind);
create index if not exists admin_membership_scope_idx on public.memberships(tenant_id,organization_id,role,id);
create index if not exists admin_guardian_student_idx on public.guardian_links(tenant_id,student_membership_id);
create function private.admin_actor(mid uuid) returns public.memberships
language plpgsql stable security definer set search_path='' as $$
declare a public.memberships%rowtype;
begin
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' or not exists(select 1 from auth.mfa_factors f where f.user_id=auth.uid() and f.status='verified') then raise exception 'MFA required' using errcode='42501'; end if;
  select m.* into a from public.memberships m join public.tenants t on t.id=m.tenant_id
  where m.id=mid and m.user_id=auth.uid() and m.active and t.active
    and m.role in ('platform_admin','district_admin','school_admin');
  if not found then raise exception 'Not authorized' using errcode='42501'; end if;
  return a;
end $$;
create function private.admin_scope(a public.memberships, oid uuid) returns boolean
language sql stable security definer set search_path='' as $$
select exists(select 1 from public.organizations o
 left join public.organizations p on p.tenant_id=o.tenant_id and p.id=o.parent_id
 left join public.organizations g on g.tenant_id=p.tenant_id and g.id=p.parent_id
 where o.tenant_id=a.tenant_id and o.id=oid and (
 (a.role='district_admin' and ((o.kind='district' and o.id=a.organization_id) or
 (o.kind='school' and p.kind='district' and p.id=a.organization_id) or
 (o.kind='class' and p.kind='school' and g.kind='district' and g.id=a.organization_id))) or
 (a.role='school_admin' and ((o.kind='school' and o.id=a.organization_id) or
 (o.kind='class' and p.kind='school' and p.id=a.organization_id)))))
$$;
-- A school admin cannot grant, deactivate or reactivate any administrative role.
create function private.admin_can_manage(a public.memberships, target_role text, oid uuid) returns boolean
language sql stable security definer set search_path='' as $$
select private.admin_scope(a,oid) and exists(select 1 from public.organizations o where o.id=oid and o.tenant_id=a.tenant_id and
 ((target_role in ('teacher','student') and o.kind='class') or (target_role='parent' and o.kind='school') or
 (target_role='school_admin' and a.role='district_admin' and o.kind='school')))
$$;
create function private.admin_audit(tid uuid, act text, target uuid) returns void
language sql security definer set search_path='' as $$
insert into public.audit_events(tenant_id,actor,action,target_id) values(tid,auth.uid(),act,target)
$$;
-- Serialize identity attachment with other v0.4 provisioning, and require explicit unassigned confirmed Auth UUIDs.
create function private.admin_unassigned_identity(uid uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until <= now()) for update;
 if not found or exists(select 1 from public.memberships m where m.user_id=uid) then
 raise exception 'Identity not eligible for new membership' using errcode='22023'; end if;
end $$;
create table private.admin_member_names(tenant_id uuid not null, membership_id uuid not null, display_name text not null check(length(display_name) between 1 and 120), primary key(tenant_id,membership_id), foreign key(tenant_id,membership_id) references public.memberships(tenant_id,id));
alter table private.admin_member_names enable row level security;
revoke all on private.admin_member_names from public,anon,authenticated;
create function public.admin_overview(p_membership uuid,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a public.memberships; orgs jsonb; people jsonb; links jsonb;
begin
 a:=private.admin_actor(p_membership);
 if p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'Invalid page' using errcode='22023'; end if;
 if a.role='platform_admin' then return jsonb_build_object('organizations','[]'::jsonb,'members','[]'::jsonb,'links','[]'::jsonb,'total',0,'org_total',0); end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into orgs from (
 select o.id,o.name,o.kind,o.parent_id from public.organizations o where private.admin_scope(a,o.id) order by o.kind,o.name,o.id limit 500) q;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into people from (
 select m.id,m.role,m.active,m.organization_id,o.name as organization_name,
 coalesce(lp.display_name, np.display_name, case when m.role='student' then 'Learner' else initcap(replace(m.role,'_',' ')) end) as display_name,
 e.grade,e.term
 from public.memberships m join public.organizations o on o.id=m.organization_id and o.tenant_id=m.tenant_id
 left join public.learner_profiles lp on lp.tenant_id=m.tenant_id and lp.student_membership_id=m.id
 left join private.admin_member_names np on np.tenant_id=m.tenant_id and np.membership_id=m.id
 left join public.enrollments e on e.tenant_id=m.tenant_id and e.student_membership_id=m.id and e.active
 where m.tenant_id=a.tenant_id and private.admin_can_manage(a,m.role,m.organization_id)
 order by m.role, m.id limit 100 offset p_offset) q;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into links from (
 select g.guardian_membership_id,g.student_membership_id,g.authorized from public.guardian_links g
 join public.memberships pm on pm.tenant_id=g.tenant_id and pm.id=g.guardian_membership_id
 join public.memberships st on st.tenant_id=g.tenant_id and st.id=g.student_membership_id
 where g.tenant_id=a.tenant_id and private.admin_can_manage(a,pm.role,pm.organization_id)
 and private.admin_can_manage(a,st.role,st.organization_id)
 order by g.guardian_membership_id,g.student_membership_id limit 500) q;
 return jsonb_build_object('organizations',orgs,'members',people,'links',links,
 'total',(select count(*) from public.memberships m where m.tenant_id=a.tenant_id and private.admin_can_manage(a,m.role,m.organization_id)),
 'org_total',(select count(*) from public.organizations o where private.admin_scope(a,o.id)));
end $$;
create function public.admin_create_organization(p_membership uuid,p_id uuid,p_parent uuid,p_kind text,p_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.memberships; parent_kind text; existing_org public.organizations; inserted uuid;
begin
 a:=private.admin_actor(p_membership);
 perform pg_advisory_xact_lock(hashtextextended(a.tenant_id::text,0));
 a:=private.admin_actor(p_membership);
 if p_id is null or p_name is null or length(btrim(p_name)) not between 1 and 150 or p_kind is null or not private.admin_scope(a,p_parent) then raise exception 'Invalid organization' using errcode='22023'; end if;
 select kind into parent_kind from public.organizations where id=p_parent and tenant_id=a.tenant_id;
 if not ((p_kind='school' and parent_kind='district' and a.role='district_admin') or (p_kind='class' and parent_kind='school')) then raise exception 'Not authorized' using errcode='42501'; end if;
 insert into public.organizations(id,tenant_id,parent_id,kind,name) values(p_id,a.tenant_id,p_parent,p_kind,btrim(p_name)) on conflict(id) do nothing returning id into inserted;
 select * into existing_org from public.organizations where id=p_id;
 if existing_org.tenant_id<>a.tenant_id or existing_org.parent_id is distinct from p_parent or existing_org.kind<>p_kind or existing_org.name<>btrim(p_name) then raise exception 'Request conflict' using errcode='22023'; end if;
 if inserted is not null then perform private.admin_audit(a.tenant_id,'admin.organization.create',p_id); end if;
 return p_id;
end $$;
-- Each batch is atomic, bounded, dry-runnable, and bound to a request ID for safe retries.
create table private.admin_roster_receipts(id uuid primary key, tenant_id uuid not null references public.tenants(id), actor_membership uuid not null, payload jsonb not null, created_at timestamptz not null default now(), foreign key(tenant_id,actor_membership) references public.memberships(tenant_id,id));
alter table private.admin_roster_receipts enable row level security;
revoke all on private.admin_roster_receipts from public,anon,authenticated;
create function public.admin_roster(p_membership uuid,p_id uuid,p_rows jsonb,p_preview boolean) returns integer
language plpgsql security definer set search_path='' as $$
declare a public.memberships; r jsonb; uid uuid; oid uuid; mid uuid; school uuid; role_name text; label text; grade_no integer; term_name text; receipt private.admin_roster_receipts;
begin
 a:=private.admin_actor(p_membership);
 if a.role not in ('district_admin','school_admin') or p_id is null or p_preview is null or p_rows is null or jsonb_typeof(p_rows)<>'array' then raise exception 'Invalid roster' using errcode='22023'; end if;
 if jsonb_array_length(p_rows) not between 1 and 100 or octet_length(p_rows::text)>100000 then raise exception 'Invalid roster size' using errcode='22023'; end if;
 -- Per-tenant serialization prevents duplicate receipts and concurrent roster mutations.
 perform pg_advisory_xact_lock(hashtextextended(a.tenant_id::text,0));
 a:=private.admin_actor(p_membership);
 select * into receipt from private.admin_roster_receipts where id=p_id;
 if found then
 if receipt.tenant_id<>a.tenant_id or receipt.actor_membership<>a.id or receipt.payload<>p_rows then raise exception 'Request conflict' using errcode='22023'; end if;
 return jsonb_array_length(p_rows);
 end if;
 if (select count(distinct lower(value->>'user_id')) from jsonb_array_elements(p_rows))<>jsonb_array_length(p_rows) then raise exception 'Duplicate or missing identity' using errcode='22023'; end if;
 for r in select value from jsonb_array_elements(p_rows) order by lower(value->>'user_id') loop
  uid:=(r->>'user_id')::uuid; oid:=(r->>'organization_id')::uuid; role_name:=r->>'role'; label:=btrim(r->>'display_name');
  grade_no:=nullif(r->>'grade','')::integer; term_name:=btrim(coalesce(r->>'term',''));
  if uid is null or oid is null or role_name is null or label is null or length(label) not between 1 and 120 or not private.admin_can_manage(a,role_name,oid) then raise exception 'Invalid roster row or scope' using errcode='22023'; end if;
  if role_name='student' then
   if grade_no is null or grade_no not between 1 and 5 or length(term_name) not between 1 and 80 then raise exception 'Invalid grade or term' using errcode='22023'; end if;
   select o.parent_id into school from public.organizations o join public.organizations s on s.tenant_id=o.tenant_id and s.id=o.parent_id and s.kind='school' where o.id=oid and o.tenant_id=a.tenant_id and o.kind='class';
   if not found then raise exception 'Invalid classroom' using errcode='22023'; end if;
  elsif grade_no is not null or term_name<>'' then raise exception 'Grade and term are student-only' using errcode='22023'; end if;
  perform private.admin_unassigned_identity(uid);
  if not p_preview then
   insert into public.memberships(tenant_id,user_id,organization_id,role) values(a.tenant_id,uid,oid,role_name) returning id into mid;
   insert into private.admin_member_names values(a.tenant_id,mid,label);
   if role_name='student' then
    insert into public.enrollments(tenant_id,student_membership_id,school_id,class_id,grade,term) values(a.tenant_id,mid,school,oid,grade_no,term_name);
    insert into public.learner_profiles(tenant_id,student_membership_id,display_name) values(a.tenant_id,mid,label);
   end if;
   perform private.admin_audit(a.tenant_id,'admin.membership.create',mid);
  end if;
 end loop;
 if not p_preview then insert into private.admin_roster_receipts values(p_id,a.tenant_id,a.id,p_rows,now()); end if;
 return jsonb_array_length(p_rows);
end $$;
create function public.admin_set_active(p_membership uuid,p_target uuid,p_active boolean) returns void
language plpgsql security definer set search_path='' as $$
declare a public.memberships; t public.memberships;
begin
 a:=private.admin_actor(p_membership);
 perform pg_advisory_xact_lock(hashtextextended(a.tenant_id::text,0));
 a:=private.admin_actor(p_membership);
 select * into t from public.memberships m where m.tenant_id=a.tenant_id and m.id=p_target for update;
 if not found or p_active is null or t.user_id=a.user_id or not private.admin_can_manage(a,t.role,t.organization_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 if t.active=p_active then return; end if;
 if p_active and t.role='student' and not exists(select 1 from public.enrollments e where e.tenant_id=t.tenant_id and e.student_membership_id=t.id and e.active and e.class_id=t.organization_id) then raise exception 'Enrollment requires review' using errcode='22023'; end if;
 update public.memberships set active=p_active where id=t.id and tenant_id=t.tenant_id;
 if not p_active then update public.guardian_links set authorized=false where tenant_id=t.tenant_id and authorized and (guardian_membership_id=t.id or student_membership_id=t.id); end if;
 perform private.admin_audit(a.tenant_id,case when p_active then 'admin.membership.activate' else 'admin.membership.deactivate' end,t.id);
end $$;
create function public.admin_guardian_link(p_membership uuid,p_guardian uuid,p_student uuid,p_authorized boolean) returns void
language plpgsql security definer set search_path='' as $$
declare a public.memberships; g public.memberships; s public.memberships;
begin
 a:=private.admin_actor(p_membership);
 perform pg_advisory_xact_lock(hashtextextended(a.tenant_id::text,0));
 a:=private.admin_actor(p_membership);
 select * into g from public.memberships m where m.tenant_id=a.tenant_id and m.id=p_guardian and m.role='parent';
 if not found then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into s from public.memberships m where m.tenant_id=a.tenant_id and m.id=p_student and m.role='student';
 if not found or p_authorized is null or not private.admin_can_manage(a,g.role,g.organization_id) or not private.admin_can_manage(a,s.role,s.organization_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_authorized and (not g.active or not s.active or not exists(select 1 from public.enrollments e where e.tenant_id=a.tenant_id and e.student_membership_id=s.id and e.active and e.class_id=s.organization_id and e.school_id=g.organization_id)) then raise exception 'Guardian and student must be active in the same school' using errcode='22023'; end if;
 insert into public.guardian_links values(a.tenant_id,g.id,s.id,p_authorized) on conflict(tenant_id,guardian_membership_id,student_membership_id) do update set authorized=excluded.authorized where public.guardian_links.authorized is distinct from excluded.authorized;
 if found then perform private.admin_audit(a.tenant_id,case when p_authorized then 'admin.guardian.authorize' else 'admin.guardian.revoke' end,s.id); end if;
end $$;
-- Platform operator can provision a new district only, never enumerate arbitrary student records.
create function public.admin_create_tenant(p_membership uuid,p_id uuid,p_name text,p_user uuid,p_admin_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.memberships; org uuid; mid uuid;
begin
 a:=private.admin_actor(p_membership);
 if a.role<>'platform_admin' or p_id is null or p_user is null or p_name is null or length(btrim(p_name)) not between 1 and 150 or p_admin_name is null or length(btrim(p_admin_name)) not between 1 and 120 then raise exception 'Not authorized or invalid input' using errcode='42501'; end if;
 -- Lock the identity before replay checks to serialize retries.
 perform 1 from auth.users u where u.id=p_user for update;
 if exists(select 1 from public.tenants t join public.memberships m on m.tenant_id=t.id and m.role='district_admin' join private.admin_member_names n on n.tenant_id=t.id and n.membership_id=m.id where t.id=p_id and t.name=btrim(p_name) and m.user_id=p_user and n.display_name=btrim(p_admin_name)) and exists(select 1 from public.audit_events e where e.tenant_id=p_id and e.actor=auth.uid() and e.action='admin.tenant.create' and e.target_id=p_id) then return p_id; end if;
 perform private.admin_unassigned_identity(p_user);
 insert into public.tenants(id,name) values(p_id,btrim(p_name));
 insert into public.organizations(tenant_id,kind,name) values(p_id,'district',btrim(p_name)) returning id into org;
 insert into public.memberships(tenant_id,user_id,organization_id,role) values(p_id,p_user,org,'district_admin') returning id into mid;
 insert into private.admin_member_names values(p_id,mid,btrim(p_admin_name));
 perform private.admin_audit(p_id,'admin.tenant.create',p_id);
 perform private.admin_audit(p_id,'admin.membership.create',mid);
 return p_id;
end $$;
revoke all on function private.admin_actor(uuid),private.admin_scope(public.memberships,uuid),private.admin_can_manage(public.memberships,text,uuid),private.admin_audit(uuid,text,uuid),private.admin_unassigned_identity(uuid) from public,anon,authenticated;
revoke all on function public.admin_overview(uuid,integer),public.admin_create_organization(uuid,uuid,uuid,text,text),public.admin_roster(uuid,uuid,jsonb,boolean),public.admin_set_active(uuid,uuid,boolean),public.admin_guardian_link(uuid,uuid,uuid,boolean),public.admin_create_tenant(uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.admin_overview(uuid,integer),public.admin_create_organization(uuid,uuid,uuid,text,text),public.admin_roster(uuid,uuid,jsonb,boolean),public.admin_set_active(uuid,uuid,boolean),public.admin_guardian_link(uuid,uuid,uuid,boolean),public.admin_create_tenant(uuid,uuid,text,uuid,text) to authenticated;
commit;
