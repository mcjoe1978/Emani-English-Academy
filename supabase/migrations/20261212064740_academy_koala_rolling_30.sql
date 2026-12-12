-- KOALA Pre-A1: server-owned illustrated bank and a rolling 30-test no-repeat window.
-- Stable identity is derived from the prompt, never from option order.
create table academy_private.koala_prompt_v1 (
  id text primary key,
  part integer not null check (part between 1 and 7),
  prompt text not null unique,
  choices text[] not null check (
    cardinality(choices)=3 and choices[1]<>choices[2] and
    choices[1]<>choices[3] and choices[2]<>choices[3]
  ),
  detail text not null
);
create index koala_prompt_v1_part_idx on academy_private.koala_prompt_v1(part);
alter table academy_private.koala_prompt_v1 enable row level security;
revoke all on academy_private.koala_prompt_v1 from public, anon, authenticated;

create table academy_private.koala_simulation_v1 (
  seq bigint generated always as identity primary key,
  student_id uuid not null references auth.users(id) on delete cascade,
  test_id uuid unique references public.academy_tests(id) on delete set null,
  prompt_ids text[] not null check (
    cardinality(prompt_ids)=35 and array_position(prompt_ids,null) is null
  )
);
create index koala_simulation_v1_student_seq_idx
  on academy_private.koala_simulation_v1(student_id,seq desc);
alter table academy_private.koala_simulation_v1 enable row level security;
revoke all on academy_private.koala_simulation_v1 from public, anon, authenticated;

with lex(group_id,word,plural,icon) as (values
 ('animals','cat','cats','🐈'),('animals','dog','dogs','🐕'),('animals','cow','cows','🐄'),('animals','horse','horses','🐎'),
 ('animals','pig','pigs','🐖'),('animals','rabbit','rabbits','🐇'),('animals','frog','frogs','🐸'),('animals','duck','ducks','🦆'),
 ('animals','turtle','turtles','🐢'),('animals','elephant','elephants','🐘'),('animals','giraffe','giraffes','🦒'),('animals','monkey','monkeys','🐒'),
 ('animals','tiger','tigers','🐅'),('animals','bear','bears','🐻'),('animals','panda','pandas','🐼'),('animals','lion','lions','🦁'),
 ('animals','owl','owls','🦉'),('animals','bee','bees','🐝'),('animals','butterfly','butterflies','🦋'),('animals','snail','snails','🐌'),
 ('fruit','apple','apples','🍎'),('fruit','pear','pears','🍐'),('fruit','banana','bananas','🍌'),('fruit','orange','oranges','🍊'),
 ('fruit','lemon','lemons','🍋'),('fruit','cherry','cherries','🍒'),('fruit','strawberry','strawberries','🍓'),('fruit','peach','peaches','🍑'),
 ('fruit','pineapple','pineapples','🍍'),('fruit','melon','melons','🍈'),('fruit','watermelon','watermelons','🍉'),('fruit','kiwi','kiwis','🥝'),
 ('things for school','pencil','pencils','✏️'),('things for school','pen','pens','🖊️'),('things for school','ruler','rulers','📏'),
 ('things for school','book','books','📕'),('things for school','notebook','notebooks','📓'),('things for school','school bag','school bags','🎒'),
 ('things for school','crayon','crayons','🖍️'),('things for school','paintbrush','paintbrushes','🖌️'),
 ('clothes','shirt','shirts','👕'),('clothes','dress','dresses','👗'),('clothes','sock','socks','🧦'),('clothes','scarf','scarves','🧣'),
 ('clothes','shoe','shoes','👟'),('clothes','coat','coats','🧥'),('clothes','hat','hats','🧢'),('clothes','boot','boots','🥾'),
 ('transport','car','cars','🚗'),('transport','bus','buses','🚌'),('transport','bike','bikes','🚲'),('transport','boat','boats','⛵'),
 ('transport','train','trains','🚆'),('transport','plane','planes','✈️'),('transport','helicopter','helicopters','🚁'),('transport','truck','trucks','🚚'),
 ('food','carrot','carrots','🥕'),('food','sandwich','sandwiches','🥪'),('food','egg','eggs','🥚'),('food','burger','burgers','🍔'),
 ('food','cake','cakes','🍰'),('food','pancake','pancakes','🥞'),('food','potato','potatoes','🥔'),('food','pepper','peppers','🫑'),
 ('food','tomato','tomatoes','🍅'),('food','cookie','cookies','🍪'),('food','onion','onions','🧅'),('food','ice cream','ice creams','🍦'),
 ('toys','kite','kites','🪁'),('toys','teddy bear','teddy bears','🧸'),('toys','robot','robots','🤖'),('toys','ball','balls','⚽'),
 ('toys','balloon','balloons','🎈'),('toys','toy blocks','toy blocks','🧱'),('toys','puzzle','puzzles','🧩'),('toys','yo-yo','yo-yos','🪀')
),
catalog as (
 select l.*, row_number() over(partition by group_id order by word)::int n,
 count(*) over(partition by group_id)::int total
 from lex l
),
paired as (
 select a.*, b.word bw,b.plural bp,b.icon bi,c.word cw,c.plural cp,c.icon ci
 from catalog a join catalog b on b.group_id=a.group_id and b.n=1+(a.n%a.total)
 join catalog c on c.group_id=a.group_id and c.n=1+((a.n+1)%a.total)
),
num(n,w) as (values (1,'one'),(2,'two'),(3,'three'),(4,'four'),(5,'five'),(6,'six'),(7,'seven'),(8,'eight'),(9,'nine')),
places(place,icon) as (values ('the library','📚'),('the playground','🛝'),('the park','🌳'),('the zoo','🦒'),('the shop','🛒'),('the cinema','🎬'),('the farm','🐄'),('the pool','🏊')),
names(name) as (values ('Mia'),('Sam'),('Eva'),('Tom'),('Ben'),('Lucy'),('Alex'),('Kim')),
bank(part,prompt,choices,detail) as (
 -- 1: label the picture, read the plural, and identify an absent item.
 select 1,format(E'Look at the picture.\n\n%s\n\nWhich word matches?',icon),
        array[word,bw,cw],format('The picture shows %s.',case when word='toy blocks' then word else (case when word~'^[aeiou]' then 'an ' else 'a ' end)||word end)
 from paired
 union all
 select 1,format(E'Look at both pictures.\n\n%s  %s\n\nComplete: I can see two ___.',icon,icon),
        array[plural,bp,cp],'Two: use “'||plural||'”.' from paired where word<>'toy blocks'
 union all
 select 1,format(E'Look at the two pictures.\n\n%s  %s\n\nWhich thing is NOT shown?',bi,ci),
        array[word,bw,cw],'There is no picture for “'||word||'”.' from paired
 union all
 -- 2: choose the illustrated answer, including contrast of count vs. noun.
 select 2,format('Which picture shows %s %s?',q.w,case when q.n=1 then word else plural end),
        array[rtrim(repeat(icon||' ',q.n)),rtrim(repeat(bi||' ',q.n)),rtrim(repeat(icon||' ',d.n))],
        'Look for '||q.w||' '||(case when q.n=1 then word else plural end)||'.'
 from paired cross join num q join num d on d.n=case when q.n<5 then q.n+1 else q.n-1 end
 where q.n between 1 and 5 and word<>'toy blocks' and bw<>'toy blocks'
 union all
 -- 3: mixed illustrated scenes; learners count the target or find its position.
 select 3,format(E'Look at the pictures.\n\n%s%s%s\n\nHow many %s can you see?',
  repeat(icon||' ',n.n/2),bi||' '||ci||' ',rtrim(repeat(icon||' ',(n.n+1)/2)),plural),
  array[n.w,prev.w,nxt.w],format('Count only the %s. There are %s.',plural,n.w)
 from paired join num n on n.n between 2 and 6
 join num prev on prev.n=n.n-1 join num nxt on nxt.n=n.n+1
 where word<>'toy blocks'
 union all
 select 3,format(E'Look at the row. The arrow shows the direction.\n\n→  %s  %s  %s\n\nWhat comes between the %s and the %s?',bi,icon,ci,bw,cw),
        array[word,bw,cw],'The middle picture shows “'||word||'”.'
 from paired where 'toy blocks' not in (word,bw,cw)
 union all
 -- 4: different grammar rules; the sentence outside the blank supplies the cue.
 select 4,format(E'%s\n\nComplete: I can see ___ %s.',icon,word),
        case when word~'^[aeiou]' then array['an','a','two'] else array['a','an','two'] end,
        'Use '||case when word~'^[aeiou]' then 'an' else 'a' end||' before “'||word||'”.'
 from lex where word<>'toy blocks'
 union all
 select 4,format(E'%s  %s\n\nComplete: There ___ two %s.',icon,icon,plural),
        array['are','is','am'],'Use “are” after “there” for two or more.'
 from lex where word<>'toy blocks'
 union all
 select 4,format(E'%s\n\nComplete: Eva ___ a%s %s in this picture.',icon,
         case when word~'^[aeiou]' then 'n' else '' end,word),
        array['has','have','having'],'Use “has” with “Eva” (she).'
 from lex where word<>'toy blocks'
 union all
 select 4,format(E'%s\n\nComplete: Do you like %s? Yes, I ___.',icon,plural),
        array['do','does','am'],'The short answer to “Do you…?” is “Yes, I do.”'
 from lex
 union all
 -- 5: independent short notes, with different comprehension targets.
 select 5,format(E'Read the message.\n\n“%s, meet me at %s at %s. Bring your bag. Alex” %s\n\nWhen should %s arrive?',
          name,place,n.w,icon,name),
        array['at '||n.w,'at '||p.w,'at '||t.w],'The message gives the time as “'||n.w||'”.'
 from places cross join names join num n on n.n between 3 and 7
 join num p on p.n=n.n-1 join num t on t.n=n.n+1 where name<>'Alex'
 union all
 select 5,format(E'Read the message.\n\n“%s, meet me at %s. I have two sandwiches for us. Kim” %s\n\nWhere should they meet?',
           name,place,icon),
        array['at '||place,'at school','at the station'],
        'Kim says “meet me at '||place||'”.'
 from places cross join names where name<>'Kim'
 union all
 select 5,format(E'Read the message.\n\n“%s, I have a picnic in the garden. Please bring the %s. Mum”\n\nWhat should %s bring?',name,word,name),
        array[word,bw,cw],'Mum asks for the '||word||'.'
 from paired cross join names where group_id in ('toys','food','fruit')
 union all
 -- 6: reason about categories, not about the position of answer buttons.
 select 6,format(E'Look at these three pictures.\n\n%s  %s  %s\n\nWhat group do they belong to?',a.icon,b.icon,c.icon),
        array[a.group_id,(case when a.group_id='clothes' then 'animals' else 'clothes' end),
        (case when a.group_id='transport' then 'toys' else 'transport' end)],'They are all in the group “'||a.group_id||'”.'
 from lex a join lex b on a.group_id=b.group_id and a.word<b.word
 join lex c on a.group_id=c.group_id and b.word<c.word
 where a.group_id in ('animals','fruit','clothes','transport','things for school','toys')
 union all
 select 6,format(E'Look at the pictures.\n\n%s  %s  %s\n\nWhich picture does not belong with the other two?',a.icon,b.icon,c.icon),
        array[c.icon,a.icon,b.icon],a.word||' and '||b.word||' belong to “'||a.group_id||'”; the '||c.word||' does not.'
 from catalog a join catalog b on a.group_id=b.group_id and a.n+1=b.n
 join catalog c on c.group_id=case when a.group_id='animals' then 'transport' else 'animals' end and c.n between 1 and 4
 where a.group_id not in ('food','fruit')
 union all
 -- 7: fill a missing initial, interior or final letter; use the picture as a cue.
 select 7,format(E'Look at the picture.\n\n%s\n\nWhich letter completes “%s_%s”?',l.icon,left(l.word,g.pos-1),substr(l.word,g.pos+1)),
        array[substr(l.word,g.pos,1),
          chr(97+(ascii(substr(l.word,g.pos,1))-97+4)%26),
          chr(97+(ascii(substr(l.word,g.pos,1))-97+9)%26)],
        'The complete word is “'||l.word||'”.'
 from lex l cross join lateral (select distinct pos from unnest(array[1,(length(l.word)+1)/2,length(l.word)]) u(pos)) g
 where l.word~'^[a-z]{3,}$'
)
insert into academy_private.koala_prompt_v1(id,part,prompt,choices,detail)
select md5(prompt),part,prompt,choices,detail from bank;

-- 30 completed OR started OR simply generated simulations block 150 items/part.
-- At least 155 items/part guarantees 5 fresh questions even with a full window.
do $$
begin
  if (select count(*) from (select part from academy_private.koala_prompt_v1 group by part having count(*)>=155) t)<>7 then
    raise exception 'KOALA bank is not large enough for the 30-test window';
  end if;
end $$;

create or replace function public.academy_generate_test(
  p_student uuid, p_count integer default 35, p_title text default null
)
returns table(test_id uuid,item_count integer,duration_minutes integer)
language plpgsql security definer set search_path = ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_parent uuid := v_actor;
  v_test_id uuid;
  v_recent text[];
  v_selected text[] := array[]::text[];
  v_opts jsonb;
  v_correct integer;
  v_qid uuid;
  v_position integer:=0;
  v_part integer;
  v_rows integer;
  q record;
begin
  if v_actor is null then raise exception 'Authentication required'; end if;
  if p_count is null or p_count<1 or p_count>35 then
    raise exception 'Question count must be between 1 and 35';
  end if;
  if p_student=v_actor then
    select m.parent_id into v_parent from public.academy_members m
    where m.user_id=v_actor and m.role='student';
    if v_parent is null then raise exception 'Linked student required'; end if;
  end if;
  if not exists (select 1 from public.academy_members m where m.user_id=v_parent and m.role='parent') then
    raise exception 'Parent account required';
  end if;
  if not exists (select 1 from public.academy_members m where m.user_id=p_student and m.parent_id=v_parent and m.role='student') then
    raise exception 'Student is not linked to this parent';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('koala-v1:'||p_student::text,0));
  select coalesce(array_agg(i.question_id),array[]::text[]) into v_recent
    from (select s.prompt_ids from academy_private.koala_simulation_v1 s
          where s.student_id=p_student order by s.seq desc limit 30) h
    cross join lateral unnest(h.prompt_ids) as i(question_id);

  insert into public.academy_tests(parent_id,student_id,title,duration_minutes,published)
  values(v_parent,p_student,'Simulare KOALA · '||pg_catalog.to_char(clock_timestamp() at time zone 'Europe/Bucharest','DD.MM HH24:MI:SS'),45,true)
  returning id into v_test_id;

  for v_part in 1..7 loop
    v_rows:=0;
    for q in
      select b.id,b.prompt,b.choices,b.detail from academy_private.koala_prompt_v1 b
      where b.part=v_part and not (b.id=any(v_recent))
      order by random() limit 5
    loop
      v_rows:=v_rows+1;
      v_position:=v_position+1;
      v_selected:=array_append(v_selected,q.id);
      select jsonb_agg(val order by random()) into v_opts from unnest(q.choices) as val;
      select ordinality-1 into strict v_correct
      from jsonb_array_elements_text(v_opts) with ordinality
      where value=q.choices[1];
      insert into public.academy_questions(test_id,position,prompt,options,skill)
      values(v_test_id,v_position,q.prompt,v_opts,'Part '||v_part)
      returning id into v_qid;
      insert into public.academy_answer_keys(question_id,correct_index,explanation,study_reference)
      values(v_qid,v_correct,q.detail,'EMANI · model de antrenament Pre-A1');
    end loop;
    if v_rows<>5 then
      raise exception 'KOALA: insufficient fresh questions for part %',v_part;
    end if;
  end loop;

  insert into academy_private.koala_simulation_v1(student_id,test_id,prompt_ids)
  values(p_student,v_test_id,v_selected);
  delete from academy_private.koala_simulation_v1 old
  where old.student_id=p_student and old.seq < (
    select s.seq from academy_private.koala_simulation_v1 s
    where s.student_id=p_student order by s.seq desc offset 29 limit 1
  );
  return query select v_test_id,35,45;
end;
$function$;
revoke all on function public.academy_generate_test(uuid,integer,text) from public,anon;
grant execute on function public.academy_generate_test(uuid,integer,text) to authenticated;
