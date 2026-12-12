begin;
-- Run inside a rolled-back transaction against the target schema.
do $test$
declare
  pa uuid := gen_random_uuid();
  ch uuid := gen_random_uuid();
  outsider uuid := gen_random_uuid();
  outsider_child uuid := gen_random_uuid();
  old_test uuid;
  generation record;
  saved_ids text[];
  history jsonb := '[]'::jsonb;
  x integer;
begin
  if has_table_privilege('authenticated','academy_private.koala_prompt_v1','select') then
    raise exception 'Unexpected bank access';
  end if;
  if has_function_privilege('anon','public.academy_generate_test(uuid,integer,text)','execute') then
    raise exception 'Unexpected anonymous RPC access';
  end if;

  insert into auth.users(id) values(pa),(ch),(outsider),(outsider_child);
  insert into public.academy_members(user_id,role,parent_id)
  values(pa,'parent',null),(ch,'student',pa),(outsider,'parent',null),(outsider_child,'student',outsider);
  insert into public.academy_tests(parent_id,student_id,title,duration_minutes,published)
  values(pa,ch,'Synthetic prior test',45,true) returning id into old_test;

  perform set_config('request.jwt.claim.sub',outsider::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',outsider)::text,true);
  begin
    perform public.academy_generate_test(ch,35,null);
    raise exception 'Unrelated parent was allowed';
  exception when raise_exception then
    if sqlerrm<>'Student is not linked to this parent' then raise; end if;
  end;

  for x in 1..70 loop
    if x%2=0 then
      perform set_config('request.jwt.claim.sub',pa::text,true);
      perform set_config('request.jwt.claims',jsonb_build_object('sub',pa)::text,true);
    else
      perform set_config('request.jwt.claim.sub',ch::text,true);
      perform set_config('request.jwt.claims',jsonb_build_object('sub',ch)::text,true);
    end if;
    select * into strict generation from public.academy_generate_test(ch,35,null);
    if generation.item_count<>35 or generation.duration_minutes<>45 then raise exception 'bad result'; end if;
    select s.prompt_ids into strict saved_ids from academy_private.koala_simulation_v1 s where s.test_id=generation.test_id;

    if (select count(distinct column1) from unnest(saved_ids) as u(column1))<>35 then
      raise exception 'Repeated prompt within test %',x;
    end if;
    if exists (
      select 1 from jsonb_array_elements(history) with ordinality h(entry,ord)
      cross join lateral jsonb_array_elements_text(h.entry) k(question_id)
      where h.ord>=greatest(1,x-30) and k.question_id=any(saved_ids)
    ) then raise exception 'Repeated prompt within 30 previous tests at %',x; end if;
    history := history || jsonb_build_array(to_jsonb(saved_ids));

    if (select count(*) from public.academy_questions q where q.test_id=generation.test_id)<>35
       or (select count(*) from (
          select q.skill from public.academy_questions q where q.test_id=generation.test_id
          group by q.skill having count(*)=5
        ) by_part)<>7 then
      raise exception 'Bad section distribution at %',x;
    end if;
    if (
      select count(*) from public.academy_questions q
      join academy_private.koala_prompt_v1 b on b.id=saved_ids[q.position]
      join public.academy_answer_keys k on k.question_id=q.id
      where q.test_id=generation.test_id and q.prompt=b.prompt and q.options->>k.correct_index=b.choices[1]
    )<>35 then raise exception 'Incorrect key at %',x; end if;
  end loop;

  if (select count(*) from academy_private.koala_simulation_v1 where student_id=ch)<>30 then
    raise exception 'Incorrect retention';
  end if;
  if not exists (select 1 from public.academy_tests where id=old_test and title='Synthetic prior test') then
    raise exception 'Existing test changed';
  end if;
end $test$;

rollback;
