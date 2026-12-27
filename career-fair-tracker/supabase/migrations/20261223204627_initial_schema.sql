create table public.companies (
  id bigint generated always as identity primary key,
  name text not null,
  wait_minutes int not null default 0
);

-- Security: anyone can read, nobody can edit from the app
alter table public.companies enable row level security;
create policy "Anyone can view companies"
  on public.companies for select using (true);
grant select on public.companies to anon, authenticated;

insert into public.companies (name, wait_minutes) values
  ('Acme Robotics', 25),
  ('Peach Software', 10),
  ('Buzz Analytics', 40);