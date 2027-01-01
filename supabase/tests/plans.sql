begin;
insert into auth.users(id,email) values ('10000000-0000-0000-0000-000000000001','a@example.invalid'),('10000000-0000-0000-0000-000000000002','b@example.invalid');
insert into public.plan_subscriptions(user_id,cycle,status,paid_until) values ('10000000-0000-0000-0000-000000000002','ANNUALLY','active',now()+interval '1 year');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
do $$
declare w uuid; p uuid; items jsonb;
begin
 if exists(select user_id from public.plan_subscriptions) then raise exception 'foreign plan visible'; end if;
 begin
  insert into public.plan_subscriptions(user_id,cycle) values(auth.uid(),'MONTHLY');
  raise exception 'unauthorized write';
 exception when insufficient_privilege then null; end;
 select id into strict w from public.workspaces where owner_id=auth.uid();
 insert into public.projects(workspace_id,created_by,name,project_type) select w,auth.uid(),'test','mindmap' from generate_series(1,3);
 begin
  insert into public.projects(workspace_id,created_by,name,project_type) values(w,auth.uid(),'four','mindmap');
  raise exception 'fourth project accepted';
 exception when raise_exception then if sqlerrm<>'free_projects_limit' then raise; end if; end;
 select id into p from public.projects limit 1;
 select jsonb_agg(jsonb_build_object('id',gen_random_uuid(),'node_type','custom','position_x',0,'position_y',0,'data','{}'::jsonb,'style','{}'::jsonb,'z_index',0,'locked',false)) into items from generate_series(1,50);
 perform public.replace_map(p,'test','{}',items,'[]');
 set constraints all immediate;
 set constraints all deferred;
 items=jsonb_set(items,'{0,id}',to_jsonb(gen_random_uuid()));
 perform public.replace_map(p,'replace','{}',items,'[]');
 set constraints all immediate;
 begin
  insert into public.project_nodes(project_id,created_by,node_type) values(p,auth.uid(),'custom');
  raise exception '51st block accepted';
 exception when raise_exception then if sqlerrm<>'free_nodes_limit' then raise; end if; end;
 if (select count(*) from public.project_nodes where project_id=p)<>50 then raise exception 'map lost'; end if;
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
do $$
declare w uuid; p uuid;
begin
 if not exists(select user_id from public.plan_subscriptions) then raise exception 'missing plan'; end if;
 select id into strict w from public.workspaces where owner_id=auth.uid();
 insert into public.projects(workspace_id,created_by,name,project_type) select w,auth.uid(),'test','mindmap' from generate_series(1,4);
 select id into p from public.projects limit 1;
 insert into public.project_nodes(project_id,created_by,node_type) select p,auth.uid(),'custom' from generate_series(1,51);
end $$;
rollback;
