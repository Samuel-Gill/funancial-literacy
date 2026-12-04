begin;

create table if not exists public.learner_profiles (
  tenant_id uuid not null references public.tenants(id),
  student_membership_id uuid not null,
  display_name text not null check (length(display_name) between 1 and 120),
  nickname text,
  learning_goal text,
  created_at timestamptz not null default now(),
  primary key (tenant_id, student_membership_id),
  foreign key (tenant_id, student_membership_id) references public.memberships(tenant_id, id)
);

alter table public.learner_profiles enable row level security;
revoke all on public.learner_profiles from anon, authenticated;
grant select, insert, update on public.learner_profiles to service_role;

insert into public.learner_profiles (tenant_id, student_membership_id, display_name, nickname, learning_goal)
select
  s.tenant_id,
  s.id,
  concat('Money Explorer ', row_number() over (partition by s.tenant_id order by s.id)),
  'Numero Friend',
  null
from public.memberships s
where s.role = 'student'
  and s.active
  and not exists (
    select 1
    from public.learner_profiles lp
    where lp.tenant_id = s.tenant_id
      and lp.student_membership_id = s.id
  );

create or replace function public.student_home_overview(p_membership uuid)
returns table(
  display_name text,
  grade smallint,
  activities bigint,
  correct_activities bigint,
  learning_goal text
)
language plpgsql
stable
security definer
set search_path=''
as $$
declare m public.memberships%rowtype;
begin
  select * into m
  from public.memberships
  where id = p_membership
    and user_id = auth.uid()
    and active
    and role = 'student'
    and private.has_tenant(tenant_id);

  if not found then
    raise exception 'Not authorized' using errcode='42501';
  end if;

  return query
  select
    coalesce(lp.display_name, 'Money Explorer'),
    e.grade,
    count(distinct (p.item_id, p.item_version)) filter (where p.event_id is not null) as activities,
    count(distinct (p.item_id, p.item_version)) filter (where p.correct) as correct_activities,
    lp.learning_goal
  from public.memberships st
  join public.enrollments e
    on e.student_membership_id = st.id
   and e.tenant_id = st.tenant_id
   and e.active
  left join public.learner_profiles lp
    on lp.student_membership_id = st.id
   and lp.tenant_id = st.tenant_id
  left join public.practice_responses p
    on p.student_membership_id = st.id
   and p.tenant_id = st.tenant_id
  where st.id = m.id
    and st.tenant_id = m.tenant_id
  group by lp.display_name, lp.learning_goal, e.grade;
end $$;

create or replace function public.teacher_roster_summary(p_membership uuid)
returns table(
  student_membership_id uuid,
  learner_name text,
  grade smallint,
  activities bigint,
  correct_activities bigint,
  last_activity timestamptz,
  recommended_next_step text
)
language plpgsql
stable
security definer
set search_path=''
as $$
declare m public.memberships%rowtype;
begin
  select * into m
  from public.memberships
  where id = p_membership
    and user_id = auth.uid()
    and active
    and role = 'teacher'
    and private.has_tenant(tenant_id);

  if not found then
    raise exception 'Not authorized' using errcode='42501';
  end if;

  return query
  select
    e.student_membership_id,
    coalesce(lp.display_name, 'Learner') as learner_name,
    e.grade,
    count(distinct (p.item_id, p.item_version)) filter (where p.event_id is not null) as activities,
    count(distinct (p.item_id, p.item_version)) filter (where p.correct) as correct_activities,
    max(p.created_at) as last_activity,
    case
      when e.grade <> 1 then 'Grade-level practice not yet available'
      when count(distinct (p.item_id, p.item_version)) filter (where p.event_id is not null) = 0 then 'Try the first Money Map activity'
      else 'Review practice responses; choose a follow-up activity'
    end as recommended_next_step
  from public.enrollments e
  join public.memberships st
    on st.id = e.student_membership_id
   and st.tenant_id = e.tenant_id
   and st.active
   and st.role = 'student'
  left join public.learner_profiles lp
    on lp.student_membership_id = st.id
   and lp.tenant_id = st.tenant_id
  left join public.practice_responses p
    on p.student_membership_id = st.id
   and p.tenant_id = st.tenant_id
  where e.tenant_id = m.tenant_id
    and e.class_id = m.organization_id
    and e.active
  group by e.student_membership_id, lp.display_name, e.grade
  order by 2;
end $$;

create or replace function public.teacher_skill_summary(p_membership uuid)
returns table(
  skill text,
  learners_attempted bigint,
  total_attempts bigint,
  correct_attempts bigint
)
language plpgsql
stable
security definer
set search_path=''
as $$
declare m public.memberships%rowtype;
begin
  select * into m
  from public.memberships
  where id = p_membership
    and user_id = auth.uid()
    and active
    and role = 'teacher'
    and private.has_tenant(tenant_id);

  if not found then
    raise exception 'Not authorized' using errcode='42501';
  end if;

  return query
  select
    i.skill,
    count(distinct p.student_membership_id) as learners_attempted,
    count(*) as total_attempts,
    count(*) filter (where p.correct) as correct_attempts
  from public.enrollments e
  join public.memberships st
    on st.id = e.student_membership_id
   and st.tenant_id = e.tenant_id
   and st.active
   and st.role = 'student'
  join public.practice_responses p
    on p.student_membership_id = st.id
   and p.tenant_id = st.tenant_id
  join private.practice_items i
    on i.id = p.item_id
   and i.version = p.item_version
  where e.tenant_id = m.tenant_id
    and e.class_id = m.organization_id
    and e.active
  group by i.skill
  order by 3 desc, i.skill;
end $$;

create or replace function public.parent_child_summary(p_membership uuid)
returns table(
  student_membership_id uuid,
  learner_name text,
  grade smallint,
  activities bigint,
  correct_activities bigint,
  last_activity timestamptz,
  learning_goal text
)
language plpgsql
stable
security definer
set search_path=''
as $$
declare m public.memberships%rowtype;
begin
  select * into m
  from public.memberships
  where id = p_membership
    and user_id = auth.uid()
    and active
    and role = 'parent'
    and private.has_tenant(tenant_id);

  if not found then
    raise exception 'Not authorized' using errcode='42501';
  end if;

  return query
  select
    e.student_membership_id,
    coalesce(lp.display_name, 'Learner') as learner_name,
    e.grade,
    count(distinct (p.item_id, p.item_version)) filter (where p.event_id is not null) as activities,
    count(distinct (p.item_id, p.item_version)) filter (where p.correct) as correct_activities,
    max(p.created_at) as last_activity,
    lp.learning_goal
  from public.guardian_links g
  join public.enrollments e
    on e.student_membership_id = g.student_membership_id
   and e.tenant_id = g.tenant_id
   and e.active
  join public.memberships st
    on st.id = g.student_membership_id
   and st.tenant_id = g.tenant_id
   and st.active
   and st.role = 'student'
  left join public.learner_profiles lp
    on lp.student_membership_id = st.id
   and lp.tenant_id = st.tenant_id
  left join public.practice_responses p
    on p.student_membership_id = st.id
   and p.tenant_id = st.tenant_id
  where g.tenant_id = m.tenant_id
    and g.guardian_membership_id = m.id
    and g.authorized
  group by e.student_membership_id, lp.display_name, lp.learning_goal, e.grade
  order by 2;
end $$;

revoke all on function
  public.student_home_overview(uuid),
  public.teacher_roster_summary(uuid),
  public.teacher_skill_summary(uuid),
  public.parent_child_summary(uuid)
from public, anon, authenticated;

grant execute on function
  public.student_home_overview(uuid),
  public.teacher_roster_summary(uuid),
  public.teacher_skill_summary(uuid),
  public.parent_child_summary(uuid)
to authenticated;

commit;
