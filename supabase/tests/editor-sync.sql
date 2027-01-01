-- Rodar no Supabase local com psql -v ON_ERROR_STOP=1. Os dados são revertidos.
begin;

do $$
declare
  owner_id uuid := gen_random_uuid();
  second_user uuid := gen_random_uuid();
  map_id uuid := gen_random_uuid();
  node_id uuid := gen_random_uuid();
  node_list jsonb;
  rev bigint;
  result jsonb;
begin
  insert into auth.users(id,email) values
    (owner_id, owner_id::text || '@example.com'), (second_user, second_user::text || '@example.com');
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  set local role authenticated;
  insert into public.projects(id,workspace_id,created_by,name,project_type)
    select map_id,w.id,auth.uid(),'Mapa de teste','mindmap' from public.workspaces w where w.owner_id=auth.uid();
  node_list := jsonb_build_array(jsonb_build_object(
    'id',node_id,'node_type','root','position_x',0,'position_y',0,
    'data',jsonb_build_object('title','Início'),'style','{}'::jsonb,'z_index',0,'locked',false
  ));
  rev := public.save_editor_graph(map_id,0,'Edição A',node_list,'[]');
  assert rev>0;
  assert public.save_editor_graph(map_id,0,'Edição B','[]','[]') = -1;
  assert public.read_editor_graph(map_id,rev) = jsonb_build_object('revision',rev);
  result := public.read_editor_graph(map_id);
  assert result->'project'->>'name' = 'Edição A';
  assert jsonb_array_length(result->'nodes') = 1;

  -- A falha de uma conexão deve anular também a alteração do bloco.
  begin
    perform public.save_editor_graph(map_id,rev,'Inválido',
      jsonb_set(node_list,'{0,data,title}','"Alterado"'::jsonb),
      jsonb_build_array(jsonb_build_object(
        'id',gen_random_uuid(),'source_node_id',node_id,'target_node_id',gen_random_uuid(),
        'edge_type','smoothstep','data','{}'::jsonb,'style','{}'::jsonb)));
    raise exception 'A conexão inválida foi aceita';
  exception when foreign_key_violation then null; end;
  assert public.read_editor_graph(map_id) = result;
  assert public.save_editor_graph(map_id,rev,'Só o título',node_list,'[]') = rev+1;
  perform set_config('request.jwt.claim.sub',second_user::text,true);
  assert public.read_editor_graph(map_id) is null;
  begin
    perform public.save_editor_graph(map_id,rev+1,'Outra conta','[]','[]');
    raise exception 'Gravação sem vínculo foi aceita';
  exception when insufficient_privilege then null; end;
  assert not has_function_privilege('anon','public.read_editor_graph(uuid,bigint)','execute');
  assert not has_function_privilege('anon','public.save_editor_graph(uuid,bigint,text,jsonb,jsonb)','execute');
end $$;
rollback;
