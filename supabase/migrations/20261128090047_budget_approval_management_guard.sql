create or replace function private.guard_budget_approval()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.approval_status = 'approved'
     and not private.has_any_app_role(array['management']::public.app_role[]) then
    raise exception 'Only Management may approve a budget.';
  end if;
  if tg_op = 'UPDATE'
     and old.approval_status = 'approved'
     and not private.has_any_app_role(array['management']::public.app_role[]) then
    raise exception 'Only Management may modify an approved budget.';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_budget_approval() from public, anon, authenticated;
drop trigger if exists guard_budget_approval on public.budgets;
create trigger guard_budget_approval
before insert or update on public.budgets
for each row execute function private.guard_budget_approval();
