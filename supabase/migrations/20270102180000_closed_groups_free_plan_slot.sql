-- The plan limit is about groups run at the same time, not groups ever opened.
-- Closed groups used to keep their place forever; now closing or deleting one lets the owner open another.
CREATE OR REPLACE FUNCTION private.create_group_from_form(p_request uuid, p_name text, p_categories text[], p_images jsonb, p_visibility text, p_capacity integer, p_delivery bigint, p_price bigint, p_product jsonb, p_details jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_listing text;
  v_group uuid;
  v_type text := p_product->>'type';
  v_category text := p_product->>'category';
  v_title text := btrim(coalesce(p_product->>'title', ''));
  v_details jsonb := coalesce(p_details, '{}'::jsonb);
  v_monthly boolean;
  v_pay_day integer;
begin
  if v_user is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;
  if p_request is null or jsonb_typeof(p_product) <> 'object'
    or jsonb_typeof(v_details) <> 'object'
    or v_type not in ('physical', 'digital')
    or char_length(v_title) not between 1 and 100
    or v_category is null or char_length(btrim(v_category)) not between 1 and 60 then
    raise exception 'invalid_product_details' using errcode = '22023';
  end if;
  if coalesce(v_details->>'billing', 'one_time') not in ('one_time', 'monthly') then
    raise exception 'invalid_billing_mode' using errcode = '22023';
  end if;
  v_monthly := coalesce(v_details->>'billing', 'one_time') = 'monthly';
  -- Monthly groups pay on a fixed day of the month (1-28, so every month has it).
  if v_monthly then
    if coalesce(v_details->>'payDay', '') !~ '^[0-9]{1,2}$'
      or (v_details->>'payDay')::integer not between 1 and 28 then
      raise exception 'invalid_pay_day' using errcode = '22023';
    end if;
    v_pay_day := (v_details->>'payDay')::integer;
  end if;
  -- Plan limit: Free runs up to 2 groups at once, Plus up to 5. Closed and deleted groups free their place.
  if ((select count(*) from public.groups g where g.owner_id = v_user and g.status <> 'cancelled' and g.closed_at is null)
     >= (case when private.effective_plan(v_user) = 'plus' then 5 else 2 end)) then
    raise exception 'group_limit_reached' using errcode = '23514';
  end if;
  -- One-time groups need a closing date for members; monthly groups use the pay day instead.
  if coalesce((v_details->>'minimumMembers')::integer, 0) not between 2 and p_capacity
    or (not v_monthly and (nullif(v_details->>'closesAt', '') is null
      or (v_details->>'closesAt')::date < current_date)) then
    raise exception 'invalid_group_details' using errcode = '22023';
  end if;

  v_listing := 'custom-' || v_user::text || '-' || p_request::text;
  insert into public.products (
    id, seller_id, title, category, kind, price_satang, art, mark,
    description, terms, details, active
  ) values (
    v_listing,
    'community',
    v_title,
    v_category,
    case when v_type = 'digital' then 'บริการ' else 'สินค้า' end,
    p_price,
    'custom',
    case when v_type = 'digital' then 'ดิจิทัล' else 'หาร' end,
    coalesce(p_product->>'description', ''),
    coalesce(p_product->>'terms', ''),
    coalesce(p_product->'productDetails', '{}'::jsonb),
    true
  )
  on conflict (id) do update set
    title = excluded.title,
    category = excluded.category,
    kind = excluded.kind,
    price_satang = excluded.price_satang,
    description = excluded.description,
    terms = excluded.terms,
    details = excluded.details;

  v_group := private.create_group_with_metadata(
    v_listing,
    p_request,
    p_name,
    p_categories,
    p_images,
    p_visibility,
    p_capacity,
    p_delivery,
    p_price
  );
  update public.groups
  set details = v_details - 'billing' - 'payDay' - case when v_monthly then 'closesAt' else '' end,
      billing_mode = coalesce(v_details->>'billing', 'one_time'),
      pay_day = v_pay_day,
      pricing_mode = 'seat_v3'
  where id = v_group and owner_id = v_user;
  perform private.refresh_group_totals(v_group);
  return v_group;
end;
$function$;
