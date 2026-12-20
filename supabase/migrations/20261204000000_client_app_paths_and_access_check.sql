-- URL scheme: /<organizations.slug>/<apps.slug>

alter table public.organizations add column slug text;
update public.organizations set slug = 'rdbg' where name = 'Red Dog Building Group';
alter table public.organizations alter column slug set not null;
alter table public.organizations add constraint organizations_slug_key unique (slug);
-- Slugs share the top level with portal routes, so reserve those.
alter table public.organizations add constraint organizations_slug_format check (
  slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  and slug not in ('login', 'admin', 'auth', 'api', 'apps')
);

-- Each app lives in one client folder; slugs are unique within it.
-- (apps is empty when this runs, so the NOT NULL column needs no backfill.)
alter table public.apps add column org_id uuid not null references public.organizations(id);
alter table public.apps drop constraint apps_slug_key;
alter table public.apps add constraint apps_org_id_slug_key unique (org_id, slug);
alter table public.apps add constraint apps_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- True when the user may open /<client>/<app>: a member of an org granted
-- the app, a super admin, or the admin who owns the app. Called by the
-- portal server with the secret key only.
create function public.can_access_app(p_user_id uuid, p_client text, p_app text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.apps a
    join public.organizations home on home.id = a.org_id
    where home.slug = p_client
      and a.slug = p_app
      and (
        exists (
          select 1
          from public.org_app_access oaa
          join public.memberships m on m.org_id = oaa.org_id
          where oaa.app_id = a.id and m.user_id = p_user_id
        )
        or exists (
          select 1 from public.admins ad
          where ad.user_id = p_user_id
            and (ad.role = 'super' or ad.id = a.owner_admin_id)
        )
      )
  );
$$;

revoke execute on function public.can_access_app(uuid, text, text) from public, anon, authenticated;
grant execute on function public.can_access_app(uuid, text, text) to service_role;
