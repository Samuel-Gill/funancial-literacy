begin;
create table private.practice_items (id text not null, version integer not null check(version>0), title text not null, workbook_page integer not null check(workbook_page between 1 and 50), skill text not null, choices jsonb not null check(jsonb_typeof(choices)='array'), answer text not null, primary key(id,version), check(choices ? answer));
create table public.practice_responses (event_id uuid primary key, tenant_id uuid not null references public.tenants(id), student_membership_id uuid not null, item_id text not null, item_version integer not null, response text not null, correct boolean not null, created_at timestamptz not null default now(), foreign key(tenant_id,student_membership_id) references public.memberships(tenant_id,id), foreign key(item_id,item_version) references private.practice_items(id,version));
create index practice_student on public.practice_responses(tenant_id,student_membership_id,created_at desc);
alter table public.practice_responses enable row level security;
revoke all on public.practice_responses from anon,authenticated;
-- No direct response mutation or access. Purpose-specific RPCs below are the only authenticated entry points.
create function private.is_grade1_student(mid uuid) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.memberships m join public.tenants t on t.id=m.tenant_id join public.enrollments e on e.tenant_id=m.tenant_id and e.student_membership_id=m.id where m.id=mid and m.user_id=auth.uid() and m.active and t.active and m.role='student' and e.active and e.grade=1)
$$;
revoke all on function private.is_grade1_student(uuid) from public,anon,authenticated;
create function public.record_practice(p_membership uuid,p_event uuid,p_item text,p_version integer,p_response text) returns boolean language plpgsql security definer set search_path='' as $$
declare tid uuid; expected text; prior public.practice_responses%rowtype; result boolean;
begin
 if not private.is_grade1_student(p_membership) then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_event is null or p_response is null or length(p_response)>150 or p_item is null or length(p_item)>100 then raise exception 'Invalid input' using errcode='22023'; end if;
 select tenant_id into strict tid from public.memberships where id=p_membership;
 select answer into expected from private.practice_items where id=p_item and version=p_version and choices ? p_response;
 if not found then raise exception 'Invalid practice item or answer' using errcode='22023'; end if;
 result:=p_response=expected;
 insert into public.practice_responses(event_id,tenant_id,student_membership_id,item_id,item_version,response,correct) values(p_event,tid,p_membership,p_item,p_version,p_response,result) on conflict(event_id) do nothing;
 select * into strict prior from public.practice_responses where event_id=p_event;
 if prior.student_membership_id<>p_membership or prior.tenant_id<>tid or prior.item_id<>p_item or prior.item_version<>p_version or prior.response<>p_response then raise exception 'Event conflict' using errcode='22023'; end if;
 return prior.correct;
end $$;
create function public.practice_progress(p_membership uuid) returns table(student_membership_id uuid,activities bigint,correct_activities bigint) language plpgsql stable security definer set search_path='' as $$
declare m public.memberships%rowtype;
begin
 select * into m from public.memberships where id=p_membership and user_id=auth.uid() and active and private.has_tenant(tenant_id);
 if not found or m.role not in ('student','teacher','parent') then raise exception 'Not authorized' using errcode='42501'; end if;
 return query select e.student_membership_id,count(distinct (p.item_id,p.item_version)) filter(where p.event_id is not null),count(distinct (p.item_id,p.item_version)) filter(where p.correct)
 from public.enrollments e join public.memberships st on st.id=e.student_membership_id and st.tenant_id=e.tenant_id and st.active and st.role='student'
 left join public.practice_responses p on p.student_membership_id=e.student_membership_id and p.tenant_id=e.tenant_id
 where e.tenant_id=m.tenant_id and e.active and e.grade=1 and ((m.role='student' and e.student_membership_id=m.id) or (m.role='teacher' and e.class_id=m.organization_id) or (m.role='parent' and exists(select 1 from public.guardian_links g where g.tenant_id=m.tenant_id and g.guardian_membership_id=m.id and g.student_membership_id=e.student_membership_id and g.authorized)))
 group by e.student_membership_id;
end $$;
revoke all on function public.record_practice(uuid,uuid,text,integer,text),public.practice_progress(uuid) from public,anon,authenticated;
grant execute on function public.record_practice(uuid,uuid,text,integer,text),public.practice_progress(uuid) to authenticated;
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('money-purpose',1,'What is money?',3,'money-purpose','["Coins", "Leaves", "Rocks"]'::jsonb,'Coins');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('penny-parade',1,'Penny Parade',5,'count-pennies','["3", "5", "8"]'::jsonb,'5');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('ten-frame',1,'Ten-Penny Treasure',7,'count-pennies','["6", "9", "10"]'::jsonb,'10');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('compare-pennies',1,'Count and Compare',8,'compare-money','["Group A: 4 pennies", "Group B: 7 pennies"]'::jsonb,'Group B: 7 pennies');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('add-pennies',1,'Penny Addition',11,'add-money','["2", "5", "6"]'::jsonb,'5');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('spend-pennies',1,'Penny Take-Away',12,'subtract-money','["5", "7", "9"]'::jsonb,'5');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('needs',1,'Needs Help Us',14,'needs-wants','["Extra toy", "Clean water", "Sticker"]'::jsonb,'Clean water');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('writing-sort',1,'Need or Want Sort',16,'needs-wants','["Toy car", "Ball", "Pencil"]'::jsonb,'Pencil');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('five-dollars',1,'Numero Has Five',17,'limited-resources','["Yes", "No"]'::jsonb,'No');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('people-work',1,'People Work',20,'work-income','["Baker", "Teacher", "Builder"]'::jsonb,'Baker');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('money-in-out',1,'Money In, Money Out',25,'cash-flow','["In", "Out"]'::jsonb,'Out');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('price-detective',1,'Which Price Is Less?',27,'compare-prices','["$2", "$3"]'::jsonb,'$2');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('goal-path',1,'Color My Goal Path',32,'save-goal','["$1", "$4", "$5"]'::jsonb,'$5');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('money-plan',1,'My Money Plan',34,'budget-plan','["$1", "$2", "$3"]'::jsonb,'$1');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('bank',1,'Put In and Take Out',38,'banking-intro','["$4", "$7", "$10"]'::jsonb,'$4');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('safe-money',1,'Safe or Risky?',43,'risk-awareness','["Closed pouch", "Loose in your hand"]'::jsonb,'Closed pouch');
insert into private.practice_items(id,version,title,workbook_page,skill,choices,answer) values('private-info',1,'Private Information',44,'privacy-safety','["Favorite color", "Password"]'::jsonb,'Password');
commit;
