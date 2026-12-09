alter table public.courses
  add column intro_ar text, add column intro_en text,
  add column requirements_ar text, add column requirements_en text,
  add column objectives_ar text[] not null default '{}', add column objectives_en text[] not null default '{}',
  add column skills_ar text[] not null default '{}', add column skills_en text[] not null default '{}',
  add column content_ar text, add column content_en text;

alter table public.offers add column package_ar text, add column package_en text, add column show_countdown boolean not null default false;

alter table public.academy_settings
  add column about_title_ar text, add column about_title_en text,
  add column mission_ar text, add column mission_en text,
  add column vision_ar text, add column vision_en text,
  add column values_ar text[] not null default '{}', add column values_en text[] not null default '{}',
  add column address_ar text, add column address_en text,
  add column building_image_url text, add column map_url text,
  add column gallery text[] not null default '{}',
  add column cta1_ar text, add column cta1_en text, add column cta2_ar text, add column cta2_en text,
  add column banner_ar text, add column banner_en text,
  add column featured_title_ar text, add column featured_title_en text,
  add column featured_sub_ar text, add column featured_sub_en text,
  add column offers_title_ar text, add column offers_title_en text,
  add column why_title_ar text, add column why_title_en text;

alter table public.profiles add column must_change_password boolean not null default false;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, phone) values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  insert into public.user_roles(user_id, role) values (new.id,'student') on conflict do nothing;
  return new;
end $$;

update public.academy_settings set
  about_title_ar='عن EduZone Academy', about_title_en='About EduZone Academy',
  about_ar='EduZone Academy بتقدم مجموعة كبيرة من كورسات اللغات والمهارات التعليمية والتكنولوجيا أونلاين لكل الأعمار والمستويات، مع مدرسين متخصصين وبرامج تعليمية حديثة مصممة علشان تلبي احتياجات كل متعلم.',
  about_en='EduZone Academy offers a wide range of online languages, educational skills, and technology courses for all ages and levels, with specialized instructors and modern educational programs designed to meet every learner''s needs.',
  address_ar='دسوق، شارع السينما، بجوار مدرسة المرشدي، كفر الشيخ، مصر',
  address_en='Desouk, Cinema Street, next to El-Morshedy School, Kafr El-Sheikh, Egypt'
where id=1;