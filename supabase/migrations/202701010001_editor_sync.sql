begin;

-- Um único snapshot evita misturar conexões e blocos de duas revisões.
create or replace function public.read_editor_graph(p_id uuid, p_since bigint default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select case when p.revision = p_since then jsonb_build_object('revision', p.revision)
    else jsonb_build_object(
      'revision', p.revision,
      'project', jsonb_build_object('id', p.id, 'name', p.name, 'project_type', p.project_type, 'viewport', p.viewport),
      'nodes', coalesce((select jsonb_agg(to_jsonb(n) - 'created_by' - 'project_id' - 'created_at' - 'updated_at'
                            order by n.created_at, n.id)
                         from public.project_nodes n where n.project_id = p.id), '[]'::jsonb),
      'edges', coalesce((select jsonb_agg(to_jsonb(e) - 'created_by' - 'project_id' - 'created_at' - 'updated_at'
                            order by e.created_at, e.id)
                         from public.project_edges e where e.project_id = p.id), '[]'::jsonb)
    ) end
  from public.projects p where p.id = p_id and private.can_view_project(p.id);
$$;

-- O bloqueio pertence apenas ao projeto editado. Uma revisão vencida não grava nada.
create or replace function public.save_editor_graph(
  p_id uuid, p_expected bigint, p_name text, p_nodes jsonb, p_edges jsonb
) returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  current_revision bigint;
  actor uuid := auth.uid();
begin
  if actor is null or not private.can_edit_project(p_id) then
    raise insufficient_privilege using message = 'Projeto indisponível';
  end if;
  if p_expected is null or p_expected < 0 or nullif(trim(p_name), '') is null
     or jsonb_typeof(p_nodes) is distinct from 'array' or jsonb_typeof(p_edges) is distinct from 'array'
     or jsonb_array_length(p_nodes) > 2000 or jsonb_array_length(p_edges) > 4000
     or exists (select 1 from jsonb_array_elements(p_nodes) el
         where coalesce(char_length(trim(el->'data'->>'title')),0) not between 1 and 240) then
    raise invalid_parameter_value using message = 'Desenho inválido';
  end if;
  select revision into strict current_revision from public.projects where id=p_id for update;
  if current_revision <> p_expected then return -1; end if;

  -- Nunca realoque um identificador que pertença a outro mapa.
  insert into public.project_nodes as dst
    (id,project_id,node_type,position_x,position_y,width,height,data,style,z_index,locked,created_by)
  select n.id,p_id,n.node_type,n.position_x,n.position_y,n.width,n.height,n.data,n.style,n.z_index,n.locked,actor
    from jsonb_to_recordset(p_nodes) as n(id uuid,node_type text,position_x float8,position_y float8,
      width float8,height float8,data jsonb,style jsonb,z_index int,locked boolean)
  on conflict (id) do update set
    node_type=excluded.node_type, position_x=excluded.position_x, position_y=excluded.position_y,
    width=excluded.width, height=excluded.height, data=excluded.data, style=excluded.style,
    z_index=excluded.z_index, locked=excluded.locked
    where dst.project_id=p_id and
      (dst.node_type,dst.position_x,dst.position_y,dst.width,dst.height,dst.data,dst.style,dst.z_index,dst.locked)
      is distinct from
      (excluded.node_type,excluded.position_x,excluded.position_y,excluded.width,excluded.height,
       excluded.data,excluded.style,excluded.z_index,excluded.locked);
  if exists (select 1 from jsonb_array_elements(p_nodes) el where not exists (
    select 1 from public.project_nodes n where n.project_id=p_id and n.id=(el->>'id')::uuid
  )) then raise invalid_parameter_value; end if;

  delete from public.project_edges where project_id=p_id
    and id not in (select (e->>'id')::uuid from jsonb_array_elements(p_edges) e);
  delete from public.project_nodes where project_id=p_id
    and id not in (select (n->>'id')::uuid from jsonb_array_elements(p_nodes) n);

  insert into public.project_edges as dst
    (id,project_id,source_node_id,target_node_id,source_handle,target_handle,edge_type,label,data,style,created_by)
  select e.id,p_id,e.source_node_id,e.target_node_id,e.source_handle,e.target_handle,e.edge_type,e.label,e.data,e.style,actor
    from jsonb_to_recordset(p_edges) as e(id uuid,source_node_id uuid,target_node_id uuid,source_handle text,
      target_handle text,edge_type text,label text,data jsonb,style jsonb)
  on conflict (id) do update set
    source_node_id=excluded.source_node_id, target_node_id=excluded.target_node_id,
    source_handle=excluded.source_handle, target_handle=excluded.target_handle,
    edge_type=excluded.edge_type, label=excluded.label, data=excluded.data, style=excluded.style
    where dst.project_id=p_id and
      (dst.source_node_id,dst.target_node_id,dst.source_handle,dst.target_handle,dst.edge_type,dst.label,dst.data,dst.style)
      is distinct from
      (excluded.source_node_id,excluded.target_node_id,excluded.source_handle,excluded.target_handle,
       excluded.edge_type,excluded.label,excluded.data,excluded.style);
  if exists (select 1 from jsonb_array_elements(p_edges) el where not exists (
    select 1 from public.project_edges e where e.project_id=p_id and e.id=(el->>'id')::uuid
  )) then raise invalid_parameter_value; end if;

  -- Os gatilhos dos blocos já avançam o contador. Uma mudança só de nome também deve avançá-lo.
  update public.projects set name=p_name, revision=greatest(revision, p_expected + 1)
    where id=p_id returning revision into strict current_revision;
  return current_revision;
end $$;

revoke all on function public.read_editor_graph(uuid,bigint), public.save_editor_graph(uuid,bigint,text,jsonb,jsonb) from public, anon;
grant execute on function public.read_editor_graph(uuid,bigint), public.save_editor_graph(uuid,bigint,text,jsonb,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
