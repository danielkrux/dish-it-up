begin;

create or replace function public.account_recipe_images(account_id uuid)
returns table(name text)
language sql stable security invoker set search_path = ''
as $$
  select objects.name from storage.objects
  where objects.bucket_id = 'recipe-images' and objects.owner_id = account_id::text
  order by objects.name limit 100;
$$;

revoke execute on function public.account_recipe_images(uuid) from public, anon, authenticated;
grant execute on function public.account_recipe_images(uuid) to service_role;

commit;
