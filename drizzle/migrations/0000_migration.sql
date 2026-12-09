
create type public.app_role as enum ('admin','student');
create type public.booking_status as enum ('pending','confirmed','contacted','enrolled','cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text, whatsapp text, governorate text, age int, avatar_url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null, unique(user_id, role)
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id=_user_id and role=_role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "own profile read" on public.profiles for select to authenticated using (auth.uid()=id or public.has_role(auth.uid(),'admin'));
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid()=id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid()=id or public.has_role(auth.uid(),'admin'));
create policy "own roles read" on public.user_roles for select to authenticated using (auth.uid()=user_id or public.has_role(auth.uid(),'admin'));

-- first account becomes admin, everyone else student
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, phone) values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  if not exists (select 1 from public.user_roles where role='admin') then
    insert into public.user_roles(user_id, role) values (new.id,'admin');
  end if;
  insert into public.user_roles(user_id, role) values (new.id,'student') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path=public as $$
begin new.updated_at = now(); return new; end $$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name_ar text not null, name_en text not null,
  description_ar text, description_en text,
  image_url text, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.categories(parent_id);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  title_ar text not null, title_en text not null,
  short_ar text, short_en text, description_ar text, description_en text,
  learn_ar text[] not null default '{}', learn_en text[] not null default '{}',
  audience_ar text, audience_en text, age_group text,
  levels text[] not null default '{}', audiences text[] not null default '{}',
  duration_ar text, duration_en text, sessions int,
  is_online boolean not null default true,
  instructor_ar text, instructor_en text,
  price numeric, promo_price numeric,
  packages jsonb not null default '[]', faq jsonb not null default '[]',
  image_url text, icon text, accent text,
  is_active boolean not null default true, is_featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.courses(category_id);
create trigger courses_touch before update on public.courses for each row execute function public.touch_updated_at();

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  title_ar text not null, title_en text not null,
  description_ar text, description_en text,
  original_price numeric, discounted_price numeric, discount_percent numeric,
  start_date date, end_date date, image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.offers(course_id);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null, author_role text, content text not null,
  rating int not null default 5, is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  course_id uuid references public.courses(id) on delete set null,
  offer_id uuid references public.offers(id) on delete set null,
  student_name text not null, parent_name text, phone text not null, whatsapp text,
  email text, age int, governorate text, level text, schedule text, notes text,
  status booking_status not null default 'pending',
  payment_status text not null default 'unpaid',
  internal_notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.bookings(user_id); create index on public.bookings(course_id); create index on public.bookings(offer_id); create index on public.bookings(status);
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();

create table public.favorites (
  user_id uuid not null, course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(user_id, course_id)
);
create index on public.favorites(course_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, title_ar text not null, title_en text not null,
  body_ar text, body_en text, is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications(user_id);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null, phone text not null, email text,
  inquiry_type text not null, course text, message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.academy_settings (
  id int primary key default 1 check (id = 1),
  hero_title_ar text, hero_title_en text, hero_desc_ar text, hero_desc_en text, hero_image_url text,
  stat_students int, stat_courses int, stat_instructors int, stat_programs int,
  whatsapp text, landline text, email text, facebook_url text, instagram_url text, tiktok_url text,
  about_ar text, about_en text, footer_ar text, footer_en text,
  faq jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

grant select on public.categories, public.courses, public.offers, public.testimonials, public.academy_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.courses, public.offers, public.testimonials, public.academy_settings to authenticated;
grant insert on public.bookings, public.contact_messages to anon, authenticated;
grant select, update, delete on public.bookings, public.contact_messages to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.categories, public.courses, public.offers, public.testimonials, public.academy_settings, public.bookings, public.contact_messages, public.favorites, public.notifications to service_role;

alter table public.categories enable row level security;
alter table public.courses enable row level security;
alter table public.offers enable row level security;
alter table public.testimonials enable row level security;
alter table public.academy_settings enable row level security;
alter table public.bookings enable row level security;
alter table public.contact_messages enable row level security;
alter table public.favorites enable row level security;
alter table public.notifications enable row level security;

create policy "public read categories" on public.categories for select to anon, authenticated using (true);
create policy "admin write categories" on public.categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create policy "public read active courses" on public.courses for select to anon using (is_active);
create policy "auth read courses" on public.courses for select to authenticated using (is_active or public.has_role(auth.uid(),'admin'));
create policy "admin write courses" on public.courses for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create policy "public read live offers" on public.offers for select to anon using (is_active and (start_date is null or start_date <= current_date) and (end_date is null or end_date >= current_date));
create policy "auth read offers" on public.offers for select to authenticated using ((is_active and (start_date is null or start_date <= current_date) and (end_date is null or end_date >= current_date)) or public.has_role(auth.uid(),'admin'));
create policy "admin write offers" on public.offers for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create policy "public read approved testimonials" on public.testimonials for select to anon using (is_approved);
create policy "auth read testimonials" on public.testimonials for select to authenticated using (is_approved or public.has_role(auth.uid(),'admin'));
create policy "admin write testimonials" on public.testimonials for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create policy "public read settings" on public.academy_settings for select to anon, authenticated using (true);
create policy "admin write settings" on public.academy_settings for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create policy "anyone books" on public.bookings for insert to anon, authenticated
  with check (status='pending' and internal_notes is null and payment_status='unpaid' and (user_id is null or user_id = auth.uid()));
create policy "own or admin read bookings" on public.bookings for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin update bookings" on public.bookings for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin delete bookings" on public.bookings for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create policy "anyone sends message" on public.contact_messages for insert to anon, authenticated with check (is_read = false);
create policy "admin read messages" on public.contact_messages for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin update messages" on public.contact_messages for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin delete messages" on public.contact_messages for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create policy "own favorites" on public.favorites for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own notifications read" on public.notifications for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own notifications update" on public.notifications for update to authenticated using (user_id = auth.uid());
create policy "own notifications delete" on public.notifications for delete to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin notifications insert" on public.notifications for insert to authenticated with check (public.has_role(auth.uid(),'admin'));

create or replace function public.notify_booking_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    insert into public.notifications(user_id, title_ar, title_en, body_ar, body_en)
    values (new.user_id,
      case when tg_op='INSERT' then 'تم استلام طلب الحجز' else 'تم تحديث حالة الحجز' end,
      case when tg_op='INSERT' then 'Booking request received' else 'Booking status updated' end,
      'الحالة الحالية: ' || new.status::text, 'Current status: ' || new.status::text);
  end if;
  return new;
end $$;
create trigger bookings_notify after insert or update on public.bookings for each row execute function public.notify_booking_status();

insert into public.academy_settings (id, hero_title_ar, hero_title_en, hero_desc_ar, hero_desc_en, whatsapp, landline, facebook_url, instagram_url, tiktok_url, about_ar, about_en, footer_ar, footer_en, faq)
values (1, 'اتعلم النهارده... وابني مستقبلك بكرة.', 'Learn Today, Build Your Tomorrow.',
 'بنقدم مجموعة كبيرة من كورسات اللغات والمهارات التعليمية والتكنولوجيا أونلاين لكل الأعمار والمستويات، مع مدرسين خبراء وبرامج تعليمية مصممة بعناية.',
 'We provide a wide range of online languages, educational skills, and technology courses for all ages and levels, with expert instructors and carefully designed learning programs.',
 '01055686316','0472560067','https://www.facebook.com/profile.php?id=61570671899232','https://www.instagram.com/eduzone.academy/','https://www.tiktok.com/@eduzone.academy3?lang=ar',
 'EduZone Academy أكاديمية تعليمية أونلاين بتقدم كورسات لغات وتكنولوجيا ومهارات تعليمية للأطفال والشباب والكبار من كل محافظات مصر ومن برّه مصر.',
 'EduZone Academy is an online learning academy offering languages, technology and educational skills courses for children, teens and adults across Egypt and abroad.',
 'تعليم أونلاين حديث لكل الأعمار.','Modern online learning for every age.',
 '[{"q_ar":"هل الكورسات أونلاين بالكامل؟","q_en":"Are the courses fully online?","a_ar":"أيوه، كل الكورسات أونلاين وتقدر تحضر من أي مكان.","a_en":"Yes, all courses are online so you can learn from anywhere."},{"q_ar":"إزاي أحجز كورس؟","q_en":"How do I book a course?","a_ar":"اختار الكورس واضغط احجز الآن واملأ البيانات، وفريقنا هيتواصل معاك لتأكيد الحجز.","a_en":"Choose a course, click Book Now and fill in the form. Our team will contact you to confirm."},{"q_ar":"إزاي بيتم الدفع؟","q_en":"How is payment handled?","a_ar":"الدفع بيتم مع الأكاديمية مباشرة بعد تأكيد الحجز.","a_en":"Payment is arranged directly with the academy after your booking is confirmed."}]');

insert into public.categories (id, slug, name_ar, name_en, description_ar, description_en, sort_order) values
('11111111-0000-0000-0000-000000000001','languages','اللغات','Languages','اكتشف العالم من خلال اللغات','Explore the World Through Languages',1),
('11111111-0000-0000-0000-000000000002','technology','التكنولوجيا والبرمجة','Technology & Programming','ابني مستقبلك بالتكنولوجيا','Build Your Future with Technology',2),
('11111111-0000-0000-0000-000000000003','skills','المهارات التعليمية','Educational Skills','اكتشف مهاراتك وأطلق إمكانياتك','Discover Your Skills and Unlock Your Potential',3);

insert into public.courses (category_id, slug, title_ar, title_en, short_ar, short_en, icon, levels, audiences, age_group, is_featured, sort_order) values
('11111111-0000-0000-0000-000000000001','english','اللغة الإنجليزية','English','تحدث الإنجليزية بثقة في الدراسة والعمل والسفر.','Speak English confidently for study, work and travel.','🇬🇧','{beginner,intermediate,advanced}','{children,adults}','6+',true,1),
('11111111-0000-0000-0000-000000000001','german','اللغة الألمانية','German','ابدأ رحلتك للدراسة والعمل في ألمانيا.','Start your path to studying and working in Germany.','🇩🇪','{beginner,intermediate,advanced}','{adults}','14+',true,2),
('11111111-0000-0000-0000-000000000001','french','اللغة الفرنسية','French','لغة الثقافة والفن بأسلوب ممتع وسهل.','The language of culture and art, taught the fun way.','🇫🇷','{beginner,intermediate,advanced}','{children,adults}','6+',false,3),
('11111111-0000-0000-0000-000000000001','turkish','اللغة التركية','Turkish','تعلم التركية للتواصل والسفر والدراسة.','Learn Turkish for travel, study and communication.','🇹🇷','{beginner,intermediate}','{adults}','12+',false,4),
('11111111-0000-0000-0000-000000000001','spanish','اللغة الإسبانية','Spanish','واحدة من أكثر اللغات انتشاراً في العالم.','One of the most widely spoken languages in the world.','🇪🇸','{beginner,intermediate}','{children,adults}','8+',false,5),
('11111111-0000-0000-0000-000000000001','chinese','اللغة الصينية','Chinese','اكتشف لغة المستقبل والتجارة العالمية.','Discover the language of global trade.','🇨🇳','{beginner,intermediate}','{children,adults}','8+',false,6),
('11111111-0000-0000-0000-000000000001','italian','اللغة الإيطالية','Italian','تعلم الإيطالية بأسلوب تفاعلي ممتع.','Learn Italian with interactive, enjoyable lessons.','🇮🇹','{beginner,intermediate}','{adults}','12+',false,7),
('11111111-0000-0000-0000-000000000001','japanese','اللغة اليابانية','Japanese','من الحروف لحد المحادثة خطوة بخطوة.','From characters to conversation, step by step.','🇯🇵','{beginner,intermediate}','{children,adults}','10+',false,8),
('11111111-0000-0000-0000-000000000002','programming-fundamentals','أساسيات البرمجة','Programming Fundamentals','أول خطوة في عالم البرمجة والتفكير المنطقي.','Your first step into programming and logical thinking.','💡','{beginner}','{children,adults}','10+',true,1),
('11111111-0000-0000-0000-000000000002','python','برمجة بايثون','Python Programming','اللغة الأشهر للمبتدئين والذكاء الاصطناعي.','The most popular language for beginners and AI.','🐍','{beginner,intermediate,advanced}','{children,adults}','11+',true,2),
('11111111-0000-0000-0000-000000000002','cpp','برمجة C++','C++ Programming','أساس قوي للبرمجة والمسابقات.','A strong foundation for programming and contests.','⚙️','{beginner,intermediate,advanced}','{adults}','13+',false,3),
('11111111-0000-0000-0000-000000000002','web-development','تطوير المواقع','Web Development','ابني مواقع حقيقية من الصفر.','Build real websites from scratch.','🌐','{beginner,intermediate,advanced}','{adults}','13+',false,4),
('11111111-0000-0000-0000-000000000002','html-css','HTML و CSS','HTML & CSS','صمم أول صفحة ويب ليك.','Design your very first web page.','🎨','{beginner}','{children,adults}','10+',false,5),
('11111111-0000-0000-0000-000000000002','javascript','جافاسكريبت','JavaScript','خلي مواقعك تفاعلية وذكية.','Make your websites interactive.','⚡','{beginner,intermediate,advanced}','{adults}','13+',false,6),
('11111111-0000-0000-0000-000000000002','artificial-intelligence','الذكاء الاصطناعي','Artificial Intelligence','افهم الذكاء الاصطناعي واستخدمه بذكاء.','Understand and use AI wisely.','🤖','{beginner,intermediate}','{children,adults}','12+',true,7),
('11111111-0000-0000-0000-000000000002','machine-learning','تعلم الآلة','Machine Learning','علّم الكمبيوتر يتعلم من البيانات.','Teach computers to learn from data.','🧠','{intermediate,advanced}','{adults}','15+',false,8),
('11111111-0000-0000-0000-000000000002','scratch','برمجة سكراتش','Scratch Programming','برمجة ممتعة للأطفال بالألعاب والقصص.','Fun programming for kids with games and stories.','🧩','{beginner}','{children}','6-12',false,9),
('11111111-0000-0000-0000-000000000002','problem-solving','حل المشكلات','Problem Solving','طوّر تفكيرك المنطقي وحل المسائل.','Sharpen logical thinking and problem solving.','🧮','{beginner,intermediate,advanced}','{children,adults}','10+',false,10),
('11111111-0000-0000-0000-000000000002','mobile-apps','تطوير تطبيقات الموبايل','Mobile App Development','اعمل تطبيقك الأول للموبايل.','Build your first mobile app.','📱','{intermediate,advanced}','{adults}','14+',false,11),
('11111111-0000-0000-0000-000000000003','arabic-language','اللغة العربية','Arabic Language','تأسيس وقواعد وقراءة وكتابة بأسلوب مبسط.','Foundations, grammar, reading and writing made simple.','📖','{beginner,intermediate,advanced}','{children,adults}','5+',true,1),
('11111111-0000-0000-0000-000000000003','mathematics','الرياضيات','Mathematics','فهم الرياضيات بدل الحفظ.','Understanding math instead of memorizing.','➗','{beginner,intermediate,advanced}','{children}','6+',false,2),
('11111111-0000-0000-0000-000000000003','math','Math (مناهج لغات)','Math','رياضيات باللغة الإنجليزية لطلاب المدارس الدولية واللغات.','Math in English for international and language-school students.','📐','{beginner,intermediate,advanced}','{children}','6+',false,3),
('11111111-0000-0000-0000-000000000003','drawing','الرسم','Drawing','أطلق خيالك وطوّر موهبتك في الرسم.','Unleash creativity and grow your drawing talent.','🖌️','{beginner,intermediate}','{children,adults}','5+',false,4),
('11111111-0000-0000-0000-000000000003','quran','القرآن الكريم','Holy Quran','حفظ وتجويد مع معلمين متخصصين.','Memorization and Tajweed with specialized teachers.','🕌','{beginner,intermediate,advanced}','{children,adults}','5+',true,5),
('11111111-0000-0000-0000-000000000003','ucmas','UCMAS','UCMAS','الحساب الذهني لتنمية الذكاء والتركيز.','Mental arithmetic to boost focus and intelligence.','🧠','{beginner,intermediate,advanced}','{children}','5-13',false,6),
('11111111-0000-0000-0000-000000000003','arabic-calligraphy','الخط العربي','Arabic Calligraphy','جمال الخط العربي بأنواعه.','The beauty of Arabic calligraphy styles.','✒️','{beginner,intermediate}','{children,adults}','8+',false,7);
