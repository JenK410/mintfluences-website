create or replace function public.create_development_project()
returns trigger language plpgsql security invoker set search_path=public as $$
declare q development_quotes; new_id uuid;
begin
 if new.status='Paid' and new.installment=0 then
  select * into q from development_quotes where id=new.quote_id for update;
  if q.project_id is null then
   insert into client_projects(title,summary,status,development_quote_id) values(q.business,q.scope,'Planning',q.id) returning id into new_id;
   update development_quotes set project_id=new_id where id=q.id;
   insert into development_changes(project_id,kind,description,status)
   values(new_id,'Onboarding','Complete your business information, brand assets, content and project requirements in the workspace.','Requested');
  end if;
 end if;
 return new;
end $$;
