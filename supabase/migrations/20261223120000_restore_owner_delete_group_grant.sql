-- Restore owner-only empty-group deletion RPC for authenticated users.
-- private.delete_group already enforces: authenticated user, owner_id = auth.uid(),
-- and no other members in the group.
grant execute on function private.delete_group(uuid, uuid) to authenticated;
grant execute on function public.delete_group(uuid, uuid) to authenticated;
