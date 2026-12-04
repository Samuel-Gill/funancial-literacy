begin;
-- Purpose-specific RPCs only. No public table API or service key in the web app.
create table private.assignments (
 id uuid primary key, tenant_id uuid not null references public.tenants(id),
 teacher_id uuid not null, class_id uuid not null,
 title text not null check(length(title) between 1 and 100),
 instructions text not null check(length(instructions)<=1000), due_date date,
 item_ids text[] not null check(cardinality(item_ids) between 1 and 17),
 target_student uuid, created_at timestamptz not null default now(),
 unique(tenant_id,id), foreign key(tenant_id,teacher_id) references public.memberships(tenant_id,id),
 foreign key(tenant_id,class_id) references public.organizations(tenant_id,id),
 foreign key(tenant_id,target_student) references public.memberships(tenant_id,id)
);
create table private.assignment_items (
 assignment_id uuid not null references private.assignments(id), item_id text not null,
 item_version integer not null, position integer not null check(position>0),
 primary key(assignment_id,item_id), unique(assignment_id,position),
 foreign key(item_id,item_version) references private.practice_items(id,version)
);
create table private.assignment_recipients (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null,
 assignment_id uuid not null, student_id uuid not null,
 round integer not null default 1 check(round between 1 and 100),
 status text not null default 'assigned' check(status in ('assigned','submitted','reviewed','revision_requested')),
 unique(assignment_id,student_id), unique(tenant_id,id),
 foreign key(tenant_id,assignment_id) references private.assignments(tenant_id,id),
 foreign key(tenant_id,student_id) references public.memberships(tenant_id,id)
);
create index assignment_recipient_student on private.assignment_recipients(tenant_id,student_id);
create table private.assignment_submissions (
 recipient_id uuid not null references private.assignment_recipients(id), round integer not null,
 answers jsonb not null check(jsonb_typeof(answers)='object'), evidence jsonb not null check(jsonb_typeof(evidence)='array'),
 submitted_at timestamptz not null default now(), primary key(recipient_id,round)
);
create table private.assignment_reviews (
 recipient_id uuid not null, round integer not null, teacher_id uuid not null references public.memberships(id),
 decision text not null check(decision in ('reviewed','revision_requested')),
 feedback text not null check(length(feedback) between 1 and 1000), share_parent boolean not null,
 reviewed_at timestamptz not null default now(), primary key(recipient_id,round),
 foreign key(recipient_id,round) references private.assignment_submissions(recipient_id,round)
);
alter table private.assignments enable row level security;
alter table private.assignment_items enable row level security;
alter table private.assignment_recipients enable row level security;
alter table private.assignment_submissions enable row level security;
alter table private.assignment_reviews enable row level security;
revoke all on private.assignments,private.assignment_items,private.assignment_recipients,private.assignment_submissions,private.assignment_reviews from public,anon,authenticated;

create function private.assignment_actor(mid uuid) returns public.memberships
language plpgsql stable security definer set search_path='' as $$
declare m public.memberships%rowtype;
begin
 select * into m from public.memberships where id=mid and user_id=auth.uid() and active and private.has_tenant(tenant_id);
 if not found or m.role not in ('teacher','student','parent') then raise exception 'Not authorized' using errcode='42501'; end if;
 return m;
end $$;
-- Require an active Grade 1 enrollment in the assignment's original class on every access.
create function private.assignment_eligible(t uuid,s uuid,c uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.memberships st join public.enrollments e on e.tenant_id=st.tenant_id and e.student_membership_id=st.id
 join public.organizations cls on cls.tenant_id=e.tenant_id and cls.id=e.class_id and cls.kind='class' and cls.parent_id=e.school_id
 join public.organizations sch on sch.tenant_id=e.tenant_id and sch.id=e.school_id and sch.kind in ('school','program')
 where st.tenant_id=t and st.id=s and st.role='student' and st.active and e.active and e.grade=1 and e.class_id=c and st.organization_id=c)
$$;
create function private.assignment_visible(m public.memberships,r private.assignment_recipients,a private.assignments) returns boolean
language sql stable security definer set search_path='' as $$
 select (m).tenant_id=(r).tenant_id and (a).tenant_id=(r).tenant_id and (a).id=(r).assignment_id
 and private.assignment_eligible((r).tenant_id,(r).student_id,(a).class_id)
 and (((m).role='teacher' and (m).id=(a).teacher_id and (m).organization_id=(a).class_id)
 or ((m).role='student' and (m).id=(r).student_id)
 or ((m).role='parent' and exists(select 1 from public.guardian_links g where g.tenant_id=(r).tenant_id and g.guardian_membership_id=(m).id and g.student_membership_id=(r).student_id and g.authorized)))
$$;
revoke all on function private.assignment_actor(uuid),private.assignment_eligible(uuid,uuid,uuid),private.assignment_visible(public.memberships,private.assignment_recipients,private.assignments) from public,anon,authenticated;

create function public.create_learning_assignment(p_membership uuid,p_id uuid,p_title text,p_instructions text,p_due date,p_items text[],p_student uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare m public.memberships%rowtype; a private.assignments%rowtype; recipients uuid[]; item_count integer;
begin
 m:=private.assignment_actor(p_membership);
 if m.role<>'teacher' then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_id is null or p_title is null or length(trim(p_title)) not between 1 and 100 or p_instructions is null or length(p_instructions)>1000 or p_items is null or cardinality(p_items) not between 1 and 17 or array_position(p_items,null) is not null then raise exception 'Invalid assignment' using errcode='22023'; end if;
 select count(*) into item_count from private.practice_items i where i.version=1 and i.id=any(p_items);
 if item_count<>cardinality(p_items) then raise exception 'Invalid or duplicate activity' using errcode='22023'; end if;
 -- Retry-safe creation: a repeated ID must have precisely the same payload and owner.
 select * into a from private.assignments where id=p_id;
 if found then
   if a.tenant_id=m.tenant_id and a.teacher_id=m.id and a.class_id=m.organization_id and a.title=trim(p_title) and a.instructions=p_instructions and a.due_date is not distinct from p_due and a.item_ids=p_items and a.target_student is not distinct from p_student then return a.id; end if;
   raise exception 'Assignment conflict' using errcode='22023';
 end if;
 if p_due is not null and (p_due<current_date-1 or p_due>current_date+366) then raise exception 'Invalid due date' using errcode='22023'; end if;
 select array_agg(e.student_membership_id order by e.student_membership_id) into recipients from public.enrollments e
 where e.tenant_id=m.tenant_id and e.class_id=m.organization_id and e.active and e.grade=1 and (p_student is null or e.student_membership_id=p_student)
 and private.assignment_eligible(m.tenant_id,e.student_membership_id,m.organization_id);
 if coalesce(cardinality(recipients),0) not between 1 and 100 then raise exception 'Select 1 to 100 eligible learners' using errcode='22023'; end if;
 insert into private.assignments(id,tenant_id,teacher_id,class_id,title,instructions,due_date,item_ids,target_student) values(p_id,m.tenant_id,m.id,m.organization_id,trim(p_title),p_instructions,p_due,p_items,p_student) on conflict(id) do nothing;
 if not found then raise exception 'Assignment already exists; reload' using errcode='22023'; end if;
 insert into private.assignment_items(assignment_id,item_id,item_version,position) select p_id,u.item,1,u.pos::integer from unnest(p_items) with ordinality as u(item,pos);
 insert into private.assignment_recipients(tenant_id,assignment_id,student_id) select m.tenant_id,p_id,s from unnest(recipients) s;
 insert into public.audit_events(tenant_id,actor,action,target_id) values(m.tenant_id,auth.uid(),'assignment.created',p_id);
 return p_id;
end $$;

create function public.learning_assignment_list(p_membership uuid,p_student uuid default null,p_offset integer default 0,p_pending boolean default false) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare m public.memberships%rowtype; result jsonb;
begin
 m:=private.assignment_actor(p_membership);
 if p_pending is null or (p_pending and m.role<>'teacher') or p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'Invalid page' using errcode='22023'; end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.recipient_id),'[]'::jsonb) into result from (
 select r.id as recipient_id,a.id as assignment_id,r.student_id,coalesce(lp.display_name,'Learner') as learner_name,a.title,a.due_date,a.created_at,r.round,r.status,cardinality(a.item_ids) as item_count
 from private.assignment_recipients r join private.assignments a on a.id=r.assignment_id and a.tenant_id=r.tenant_id
 left join public.learner_profiles lp on lp.tenant_id=r.tenant_id and lp.student_membership_id=r.student_id
 where r.tenant_id=m.tenant_id and (p_student is null or r.student_id=p_student) and private.assignment_visible(m,r,a) and (not p_pending or r.status='submitted')
 order by a.created_at desc,r.id limit 51 offset p_offset) q;
 return result;
end $$;

create function public.learning_assignment_detail(p_membership uuid,p_recipient uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare m public.memberships%rowtype; r private.assignment_recipients%rowtype; a private.assignments%rowtype; items jsonb; history jsonb; name text;
begin
 m:=private.assignment_actor(p_membership);
 select * into r from private.assignment_recipients where id=p_recipient and tenant_id=m.tenant_id;
 if not found then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into a from private.assignments where id=r.assignment_id and tenant_id=m.tenant_id;
 if not found or not private.assignment_visible(m,r,a) then raise exception 'Not authorized' using errcode='42501'; end if;
 select coalesce(lp.display_name,'Learner') into name from public.learner_profiles lp where lp.tenant_id=r.tenant_id and lp.student_membership_id=r.student_id;
 select jsonb_agg(jsonb_build_object('id',i.item_id,'version',i.item_version) order by i.position) into items from private.assignment_items i where i.assignment_id=a.id;
 select coalesce(jsonb_agg(jsonb_build_object('round',s.round,'submitted_at',s.submitted_at,'correct_count',(select count(*) from jsonb_array_elements(s.evidence) x where (x->>'correct')::boolean), 'evidence',case when m.role='teacher' then s.evidence else null end,'decision',v.decision,'feedback',case when m.role<>'parent' or v.share_parent then v.feedback else null end,'share_parent',case when m.role='teacher' then v.share_parent else null end) order by s.round desc),'[]'::jsonb) into history
 from private.assignment_submissions s left join private.assignment_reviews v on v.recipient_id=s.recipient_id and v.round=s.round where s.recipient_id=r.id;
 return jsonb_build_object('recipient_id',r.id,'student_id',r.student_id,'learner_name',coalesce(name,'Learner'),'title',a.title,'instructions',a.instructions,'due_date',a.due_date,'round',r.round,'status',r.status,'items',items,'history',history);
end $$;

create function public.submit_learning_assignment(p_membership uuid,p_recipient uuid,p_round integer,p_answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare m public.memberships%rowtype; r private.assignment_recipients%rowtype; a private.assignments%rowtype; old private.assignment_submissions%rowtype; i record; answer text; evidence jsonb:='[]'::jsonb; n integer;
begin
 m:=private.assignment_actor(p_membership);
 if m.role<>'student' then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into r from private.assignment_recipients where id=p_recipient and tenant_id=m.tenant_id for update;
 if not found then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into a from private.assignments where id=r.assignment_id and tenant_id=m.tenant_id;
 if not found or not private.assignment_visible(m,r,a) then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_answers is null or jsonb_typeof(p_answers)<>'object' or length(p_answers::text)>10000 or p_round is null then raise exception 'Invalid answers' using errcode='22023'; end if;
 select * into old from private.assignment_submissions where recipient_id=r.id and round=p_round;
 if found then if old.answers=p_answers then return true; end if; raise exception 'Submission conflict' using errcode='22023'; end if;
 if p_round<>r.round or r.status not in ('assigned','revision_requested') then raise exception 'Assignment not open' using errcode='22023'; end if;
 select count(*) into n from jsonb_object_keys(p_answers);
 if n<>cardinality(a.item_ids) then raise exception 'Answer every activity' using errcode='22023'; end if;
 for i in select ai.item_id,ai.item_version,pi.title,pi.choices,pi.answer as expected from private.assignment_items ai join private.practice_items pi on pi.id=ai.item_id and pi.version=ai.item_version where ai.assignment_id=a.id order by ai.position loop
   answer:=p_answers->>i.item_id;
   if jsonb_typeof(p_answers->i.item_id) is distinct from 'string' or answer is null or not (i.choices ? answer) then raise exception 'Invalid answer' using errcode='22023'; end if;
   evidence:=evidence||jsonb_build_array(jsonb_build_object('item_id',i.item_id,'version',i.item_version,'title',i.title,'response',answer,'correct',answer=i.expected));
   -- Include assignment work in existing practice totals without treating it as mastery.
   perform public.record_practice(m.id,gen_random_uuid(),i.item_id,i.item_version,answer);
 end loop;
 insert into private.assignment_submissions(recipient_id,round,answers,evidence) values(r.id,p_round,p_answers,evidence);
 update private.assignment_recipients set status='submitted' where id=r.id;
 insert into public.audit_events(tenant_id,actor,action,target_id) values(m.tenant_id,auth.uid(),'assignment.submitted',r.id);
 return true;
end $$;

create function public.review_learning_assignment(p_membership uuid,p_recipient uuid,p_round integer,p_decision text,p_feedback text,p_share_parent boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare m public.memberships%rowtype; r private.assignment_recipients%rowtype; a private.assignments%rowtype; old private.assignment_reviews%rowtype;
begin
 m:=private.assignment_actor(p_membership);
 if m.role<>'teacher' then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into r from private.assignment_recipients where id=p_recipient and tenant_id=m.tenant_id for update;
 if not found then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into a from private.assignments where id=r.assignment_id and tenant_id=m.tenant_id;
 if not found or not private.assignment_visible(m,r,a) then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_decision is null or p_decision not in ('reviewed','revision_requested') or p_feedback is null or length(trim(p_feedback)) not between 1 and 1000 or p_share_parent is null or p_round is null then raise exception 'Invalid review' using errcode='22023'; end if;
 select * into old from private.assignment_reviews where recipient_id=r.id and round=p_round;
 if found then if old.teacher_id=m.id and old.decision=p_decision and old.feedback=trim(p_feedback) and old.share_parent=p_share_parent then return true; end if; raise exception 'Review conflict' using errcode='22023'; end if;
 if r.status<>'submitted' or r.round<>p_round or (p_decision='revision_requested' and r.round>=100) then raise exception 'No current submission to review' using errcode='22023'; end if;
 insert into private.assignment_reviews(recipient_id,round,teacher_id,decision,feedback,share_parent) values(r.id,r.round,m.id,p_decision,trim(p_feedback),p_share_parent);
 update private.assignment_recipients set status=p_decision,round=round+case when p_decision='revision_requested' then 1 else 0 end where id=r.id;
 insert into public.audit_events(tenant_id,actor,action,target_id) values(m.tenant_id,auth.uid(),'assignment.'||p_decision,r.id);
 return true;
end $$;

revoke all on function public.create_learning_assignment(uuid,uuid,text,text,date,text[],uuid),public.learning_assignment_list(uuid,uuid,integer,boolean),public.learning_assignment_detail(uuid,uuid),public.submit_learning_assignment(uuid,uuid,integer,jsonb),public.review_learning_assignment(uuid,uuid,integer,text,text,boolean) from public,anon,authenticated;
grant execute on function public.create_learning_assignment(uuid,uuid,text,text,date,text[],uuid),public.learning_assignment_list(uuid,uuid,integer,boolean),public.learning_assignment_detail(uuid,uuid),public.submit_learning_assignment(uuid,uuid,integer,jsonb),public.review_learning_assignment(uuid,uuid,integer,text,text,boolean) to authenticated;
create function public.teacher_learner_practice(p_membership uuid,p_student uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare m public.memberships%rowtype; result jsonb;
begin
 m:=private.assignment_actor(p_membership);
 if m.role<>'teacher' or not private.assignment_eligible(m.tenant_id,p_student,m.organization_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.event_id),'[]'::jsonb) into result from (
 select p.event_id,i.title,p.response,p.correct,p.created_at from public.practice_responses p join private.practice_items i on i.id=p.item_id and i.version=p.item_version
 where p.tenant_id=m.tenant_id and p.student_membership_id=p_student order by p.created_at desc,p.event_id limit 50) q;
 return result;
end $$;
revoke all on function public.teacher_learner_practice(uuid,uuid) from public,anon,authenticated;
grant execute on function public.teacher_learner_practice(uuid,uuid) to authenticated;
commit;
