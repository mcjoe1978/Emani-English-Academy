-- EMANI ENGLISH ACADEMY: secure adaptive test generation.
-- Candidates must be verified, attached to approved curriculum units and sources,
-- and belong to an active module. No draft item is exposed to learners.

create or replace function public.academy_bank_summary()
returns table (approved_questions bigint, active_modules bigint)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  return query
  select count(*)::bigint,
         count(distinct m.code)::bigint
  from academy_private.question_bank q
  join academy_private.learning_modules m
    on m.code = q.module_code and m.active
  join academy_private.curriculum_units cu
    on cu.id = q.curriculum_unit_id and cu.approved
  join academy_private.educational_sources s
    on s.code = cu.source_code and s.status = 'approved'
  where q.status = 'verified';
end;
$$;

revoke all on function public.academy_bank_summary() from public, anon;
grant execute on function public.academy_bank_summary() to authenticated;

create or replace function public.academy_generate_test(
  p_student uuid,
  p_count integer default 35,
  p_title text default null
)
returns table (test_id uuid, item_count integer, duration_minutes integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent uuid := auth.uid();
  v_test_id uuid;
  v_duration integer;
  v_available integer;
  v_title text;
begin
  if v_parent is null then
    raise exception 'Authentication required';
  end if;
  if p_count is null or p_count < 1 or p_count > 35 then
    raise exception 'Question count must be between 1 and 35';
  end if;
  if not exists (
    select 1 from public.academy_members m
    where m.user_id = v_parent and m.role = 'parent'
  ) then
    raise exception 'Parent account required';
  end if;
  if not exists (
    select 1 from public.academy_members m
    where m.user_id = p_student and m.parent_id = v_parent and m.role = 'student'
  ) then
    raise exception 'Student is not linked to this parent';
  end if;

  select count(*)::integer into v_available
  from academy_private.question_bank q
  join academy_private.learning_modules m
    on m.code = q.module_code and m.active
  join academy_private.curriculum_units cu
    on cu.id = q.curriculum_unit_id and cu.approved
  join academy_private.educational_sources s
    on s.code = cu.source_code and s.status = 'approved'
  where q.status = 'verified';

  if v_available < p_count then
    raise exception 'Not enough approved questions. Available: %, requested: %', v_available, p_count;
  end if;

  v_duration := greatest(10, ceil(p_count * 45.0 / 35)::integer);
  v_title := coalesce(nullif(btrim(p_title), ''), 'KOALA Pre-A1 · ' || to_char(now(), 'DD.MM.YYYY HH24:MI'));

  insert into public.academy_tests(parent_id, student_id, title, duration_minutes, published)
  values (v_parent, p_student, v_title, v_duration, false)
  returning id into v_test_id;

  with skill_history as (
    select q.skill,
           avg(case when a.answers -> q.id::text = to_jsonb(k.correct_index)
                    then 0.0 else 1.0 end) as error_rate
    from public.academy_attempts a
    join public.academy_questions q on q.test_id = a.test_id
    join public.academy_answer_keys k on k.question_id = q.id
    where a.student_id = p_student
      and a.submitted_at is not null
      and a.answers ? q.id::text
      and a.submitted_at > now() - interval '90 days'
    group by q.skill
  ), candidates as (
    select q.id, q.skill, q.prompt, q.options, q.correct_index,
           coalesce(h.error_rate, 0.0) as error_rate,
           exists (
             select 1 from public.academy_attempts a
             join public.academy_questions old_q on old_q.test_id = a.test_id
             where a.student_id = p_student
               and a.submitted_at is not null
               and old_q.bank_question_id = q.id
               and a.submitted_at > now() - interval '30 days'
           ) as seen_recently
    from academy_private.question_bank q
    join academy_private.learning_modules m
      on m.code = q.module_code and m.active
    join academy_private.curriculum_units cu
      on cu.id = q.curriculum_unit_id and cu.approved
    join academy_private.educational_sources s
      on s.code = cu.source_code and s.status = 'approved'
    left join skill_history h on h.skill = q.skill
    where q.status = 'verified'
  ), chosen as (
    select * from candidates
    order by (case when seen_recently then 0 else 0.25 end)
             + error_rate * 0.75 + random() desc
    limit p_count
  )
  insert into public.academy_questions(test_id, position, prompt, options, skill, bank_question_id)
  select v_test_id, row_number() over (order by (case when seen_recently then 0 else 0.25 end)
                                       + error_rate * 0.75 + random() desc)::integer,
         prompt, options, skill, id
  from chosen;

  insert into public.academy_answer_keys(question_id, correct_index, explanation, study_reference)
  select aq.id, qb.correct_index, qb.explanation, qb.study_reference
  from public.academy_questions aq
  join academy_private.question_bank qb on qb.id = aq.bank_question_id
  where aq.test_id = v_test_id;

  update public.academy_tests set published = true where id = v_test_id;

  return query select v_test_id, p_count, v_duration;
end;
$$;

revoke all on function public.academy_generate_test(uuid, integer, text) from public, anon;
grant execute on function public.academy_generate_test(uuid, integer, text) to authenticated;

comment on function public.academy_generate_test(uuid, integer, text) is
  'Creates and publishes a parent-assigned test using only verified questions in approved curriculum units and sources; recent weak skills are weighted higher.';
