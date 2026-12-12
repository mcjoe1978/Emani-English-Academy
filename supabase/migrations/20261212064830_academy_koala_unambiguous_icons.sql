-- Remove multi-object/ambiguous glyphs so children count the objects pictured,
-- not the number of characters. Existing tests and their answer keys are untouched.
delete from academy_private.koala_prompt_v1
where concat_ws(' ',prompt,array_to_string(choices,' ')) ~ '[🍒🧦🥞🧱🍰]';

do $$
begin
  if (select count(*) from (select part from academy_private.koala_prompt_v1 group by part having count(*)>=155) t)<>7 then
    raise exception 'KOALA bank is not large enough for the 30-test window';
  end if;
end $$;
