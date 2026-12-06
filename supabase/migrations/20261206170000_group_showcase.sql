-- The "groups so far" folder on /explore shows how many groups have run on HarnKhong, including
-- private (link-only) ones that visitors cannot read under RLS. This returns only aggregates and a
-- few cards. A private group's card carries its name, category and member count, but never its id
-- (the invite link stays secret) or its pictures.
create or replace function public.group_showcase(p_limit integer default 4)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with g as (
    select
      gr.id,
      gr.name,
      gr.category,
      gr.images,
      gr.visibility,
      gr.capacity,
      gr.closed_at,
      gr.created_at,
      (select count(*) from public.group_members m where m.group_id = gr.id)::int as members
    from public.groups gr
    where gr.status <> 'cancelled'
  ),
  shown as (
    -- everything the open-groups list above does not already show
    select
      g.*,
      case
        when g.visibility <> 'public' then 'private'
        when g.closed_at is not null then 'closed'
        else 'full'
      end as kind
    from g
    where g.visibility <> 'public' or g.closed_at is not null or g.members >= g.capacity
    order by coalesce(g.closed_at, g.created_at) desc
    limit greatest(0, least(coalesce(p_limit, 4), 8))
  )
  select jsonb_build_object(
    'total_groups', (select count(*) from g),
    'total_members', (select coalesce(sum(members), 0) from g),
    'private_groups', (select count(*) from g where visibility <> 'public'),
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', case when s.kind = 'private' then null else s.id end,
        'name', s.name,
        'image', case when s.kind = 'private' then null else s.images ->> 0 end,
        'category', s.category,
        'members', s.members,
        'capacity', s.capacity,
        'kind', s.kind
      ) order by coalesce(s.closed_at, s.created_at) desc)
      from shown s
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.group_showcase(integer) from public;
grant execute on function public.group_showcase(integer) to anon, authenticated;
