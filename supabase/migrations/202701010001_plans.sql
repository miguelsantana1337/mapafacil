create table public.plan_subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  attempt uuid unique not null default gen_random_uuid(),
  cycle text not null check (cycle in ('MONTHLY','ANNUALLY')),
  checkout_id text unique,
  subscription_id text unique,
  customer_id text,
  status text not null default 'pending' check (status in ('pending','active','cancelled','revoked')),
  paid_until timestamptz,
  synced_at timestamptz
);
alter table public.plan_subscriptions enable row level security;
revoke all on public.plan_subscriptions from public, anon, authenticated;
grant select (user_id,cycle,status,paid_until) on public.plan_subscriptions to authenticated;
grant select,insert,update,delete on public.plan_subscriptions to service_role;
create policy own_plan on public.plan_subscriptions for select to authenticated using (user_id=(select auth.uid()));

create function private.check_plan_limits() returns trigger
language plpgsql security definer set search_path='' as $$
declare owner uuid;
begin
  if tg_table_name='projects' then
    if new.status <> 'active' then return new; end if;
    if tg_op='UPDATE' and old.status='active' and old.workspace_id=new.workspace_id then return new; end if;
    select owner_id into owner from public.workspaces where id=new.workspace_id for update;
  else
    if tg_op='UPDATE' and old.project_id=new.project_id then return new; end if;
    select w.owner_id into owner from public.projects p join public.workspaces w on w.id=p.workspace_id
      where p.id=new.project_id for update of p;
  end if;
  if exists(select from public.plan_subscriptions where user_id=owner and status in ('active','cancelled') and paid_until>now()) then return new; end if;
  if tg_table_name='projects' then
    if (select count(*) from public.projects where workspace_id=new.workspace_id and status='active')>3 then
      raise exception 'free_projects_limit';
    end if;
  elsif (select count(*) from public.project_nodes where project_id=new.project_id)>50 then
    raise exception 'free_nodes_limit';
  end if;
  return new;
end $$;
revoke all on function private.check_plan_limits() from public, anon, authenticated;
create trigger plan_projects after insert or update of workspace_id,status on public.projects
for each row execute function private.check_plan_limits();
-- Deferred until obsolete blocks have been removed in the same transaction.
create constraint trigger plan_nodes after insert or update of project_id on public.project_nodes
deferrable initially deferred for each row execute function private.check_plan_limits();

create function public.replace_map(target uuid, title text, view_data jsonb, blocks jsonb, links jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if jsonb_typeof(blocks) is distinct from 'array' or jsonb_typeof(links) is distinct from 'array'
    or jsonb_array_length(blocks)>2000 or jsonb_array_length(links)>4000 then raise exception 'invalid_graph'; end if;
  update public.projects set name=title,viewport=view_data where id=target;
  if not found then raise exception 'invalid_project'; end if;

  insert into public.project_nodes as n (id,project_id,node_type,position_x,position_y,width,height,data,style,z_index,locked,created_by)
    select id,target,node_type,position_x,position_y,width,height,data,style,z_index,locked,auth.uid()
    from jsonb_populate_recordset(null::public.project_nodes,blocks)
    on conflict(id) do update set node_type=excluded.node_type, position_x=excluded.position_x,
      position_y=excluded.position_y,width=excluded.width,height=excluded.height,data=excluded.data,
      style=excluded.style,z_index=excluded.z_index,locked=excluded.locked where n.project_id=target;
  if (select count(*) from public.project_nodes where project_id=target and id in
    (select (v->>'id')::uuid from jsonb_array_elements(blocks) v))<>jsonb_array_length(blocks) then raise exception 'invalid_nodes'; end if;

  insert into public.project_edges as e (id,project_id,source_node_id,target_node_id,source_handle,target_handle,edge_type,data,label,style,created_by)
    select id,target,source_node_id,target_node_id,source_handle,target_handle,edge_type,data,label,style,auth.uid()
    from jsonb_populate_recordset(null::public.project_edges,links)
    on conflict(id) do update set source_node_id=excluded.source_node_id,target_node_id=excluded.target_node_id,
      source_handle=excluded.source_handle,target_handle=excluded.target_handle,edge_type=excluded.edge_type,
      data=excluded.data,label=excluded.label,style=excluded.style where e.project_id=target;

  delete from public.project_edges where project_id=target and id not in (select (v->>'id')::uuid from jsonb_array_elements(links) v);
  delete from public.project_nodes where project_id=target and id not in (select (v->>'id')::uuid from jsonb_array_elements(blocks) v);
  if (select count(*) from public.project_edges where project_id=target)<>jsonb_array_length(links) then raise exception 'invalid_edges'; end if;
end $$;
revoke all on function public.replace_map(uuid,text,jsonb,jsonb,jsonb) from public,anon;
grant execute on function public.replace_map(uuid,text,jsonb,jsonb,jsonb) to authenticated;

-- Ownership is managed by the backend, never by the personal workspace editor.
revoke update on public.workspaces from authenticated;
grant update(name) on public.workspaces to authenticated;
