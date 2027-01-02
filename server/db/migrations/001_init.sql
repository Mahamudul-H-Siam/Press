-- Press ডাটাবেজের প্রথম গঠন (PostgreSQL 14 বা তার পরের)।
-- এই ফাইল একবার চলার পর আর বদলানো যাবে না। নতুন বদল মানে নতুন ফাইল: 002_..., 003_...

-- ---------------------------------------------------------------- তালিকা
-- এগুলোর সারি আসে src/data/options.js আর src/data/tiers.js থেকে (server/db/reference.js বসায়)।
create table job_types (id text primary key, bn text not null, en text not null, sort smallint not null);
create table districts (id text primary key, bn text not null, en text not null, sort smallint not null);
create table papers    (id text primary key, bn text not null, en text not null, sort smallint not null);
create table colours   (id text primary key, bn text not null, en text not null, sort smallint not null);
create table finishes  (id text primary key, bn text not null, en text not null, sort smallint not null);
create table proofs    (id text primary key, bn text not null, en text not null, sort smallint not null);
create table units     (id text primary key, bn text not null, en text not null, sort smallint not null);
create table tiers (
  level       smallint primary key check (level between 1 and 3),
  bn          text not null,
  en          text not null,
  monthly_fee integer not null check (monthly_fee >= 0)
);

create type org_status         as enum ('pending', 'approved', 'rejected');
create type user_role          as enum ('buyer', 'press', 'admin');
create type tender_status      as enum ('open', 'awarded');
create type bid_status         as enum ('sent', 'short', 'won', 'lost');
create type application_kind   as enum ('company_signup', 'press_signup', 'press_upgrade');
create type application_status as enum ('wait', 'ok', 'no');

-- বাজেট থেকে প্রেসের ধাপ। src/data/tiers.js-এর tierFor-এর সমান, টেস্ট দুটো মিলিয়ে দেখে।
create function tier_for(budget numeric) returns smallint language sql immutable parallel safe as
$$ select (case when budget > 5000000 then 3 when budget > 1000000 then 2 else 1 end)::smallint $$;

-- শেষ দিন বাংলাদেশের তারিখ ধরে, সার্ভার যে দেশেই থাকুক।
create function bd_today() returns date language sql stable as
$$ select (now() at time zone 'Asia/Dhaka')::date $$;

create function touch_updated_at() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------- কোম্পানি ও প্রেস
create table companies (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name_bn       text not null check (length(name_bn) between 1 and 200),
  name_en       text not null check (length(name_en) between 1 and 200),
  about_bn      text not null default '',
  about_en      text not null default '',
  district_id   text not null references districts,
  trade_licence text not null,
  status        org_status not null default 'pending',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table presses (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name_bn       text not null check (length(name_bn) between 1 and 200),
  name_en       text not null check (length(name_en) between 1 and 200),
  address_bn    text not null,
  address_en    text not null,
  district_id   text references districts,
  trade_licence text not null,
  machine_bn    text not null,
  machine_en    text not null,
  tier          smallint not null default 1 references tiers,
  jobs_done     integer not null default 0 check (jobs_done >= 0),
  since_year    smallint check (since_year between 1900 and 2100),
  status        org_status not null default 'pending',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create table press_machines (
  press_id uuid not null references presses on delete cascade,
  position smallint not null,
  name_bn  text not null,
  name_en  text not null,
  primary key (press_id, position)
);
create table press_job_types (
  press_id    uuid not null references presses on delete cascade,
  job_type_id text not null references job_types,
  primary key (press_id, job_type_id)
);
create table press_finishes (
  press_id  uuid not null references presses on delete cascade,
  finish_id text not null references finishes,
  primary key (press_id, finish_id)
);

-- ---------------------------------------------------------------- অ্যাকাউন্ট ও লগইন
create table users (
  id            uuid primary key default gen_random_uuid(),
  role          user_role not null,
  company_id    uuid references companies,
  press_id      uuid references presses,
  email         text check (email = lower(email) and email like '%_@_%'),
  phone         text check (phone ~ '^8801[3-9][0-9]{8}$'),
  password_hash text not null,
  failed_logins smallint not null default 0,
  locked_until  timestamptz,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint users_reachable check (email is not null or phone is not null),
  -- প্রতিটা অ্যাকাউন্ট ঠিক একটা দিকের: কোম্পানি, প্রেস বা অ্যাডমিন
  constraint users_one_side check (
    (role = 'buyer' and company_id is not null and press_id is null) or
    (role = 'press' and press_id is not null and company_id is null) or
    (role = 'admin' and company_id is null and press_id is null))
);
create unique index users_email_key on users (email);
create unique index users_phone_key on users (phone);
create index users_company_idx on users (company_id);
create index users_press_idx on users (press_id);

-- টোকেন নিজে কোথাও রাখা হয় না, শুধু তার SHA-256। ডাটাবেজ ফাঁস হলেও কেউ সেশন চালু করতে পারবে না।
create table sessions (
  token_hash bytea primary key,
  user_id    uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user_idx on sessions (user_id);
create index sessions_expires_idx on sessions (expires_at);

-- নিবন্ধন আর ধাপ বাড়ানোর আবেদন, যাচাই দলের তালিকা
create table applications (
  id          bigint generated always as identity primary key,
  kind        application_kind not null,
  company_id  uuid references companies on delete cascade,
  press_id    uuid references presses on delete cascade,
  target_tier smallint references tiers,
  status      application_status not null default 'wait',
  decided_by  uuid references users,
  decided_at  timestamptz,
  created_at  timestamptz not null default now(),
  check ((kind = 'company_signup' and company_id is not null and press_id is null) or
         (kind <> 'company_signup' and press_id is not null and company_id is null)),
  check ((kind = 'press_upgrade') = (target_tier is not null)),
  check ((status = 'wait') = (decided_at is null))
);
-- একজনের একসাথে একটাই আবেদন ঝুলে থাকতে পারে
create unique index applications_one_waiting on applications (coalesce(company_id, press_id)) where status = 'wait';
create index applications_press_idx on applications (press_id);

-- ---------------------------------------------------------------- টেন্ডার
create sequence tender_code_seq start 5001;
create table tenders (
  id             bigint generated always as identity primary key,
  code           text not null unique default 'PR-' || nextval('tender_code_seq'),
  company_id     uuid not null references companies,
  created_by     uuid references users,
  job_type_id    text not null references job_types,
  title_bn       text not null check (length(title_bn) between 1 and 200),
  title_en       text not null check (length(title_en) between 1 and 200),
  repeat_key     text,                 -- একই জিনিস বারবার ছাপালে একই চিহ্ন, আগের রেটের সাথে তুলনার জন্য
  quantity       integer not null check (quantity > 0),
  unit_id        text not null references units,
  size_bn        text not null,
  size_en        text not null,
  paper_id       text not null references papers,
  colour_id      text not null references colours,
  proof_id       text not null references proofs,
  leaves         integer check (leaves > 0),
  same_pages     boolean not null default false,
  cover_gsm      smallint check (cover_gsm > 0),
  cover_bn       text,
  cover_en       text,
  district_id    text not null references districts,
  budget_min     numeric(14, 2) not null check (budget_min > 0),
  budget_max     numeric(14, 2) not null,
  tier           smallint not null generated always as (tier_for(budget_max)) stored,
  deadline       date not null,
  note_bn        text not null default '',
  note_en        text not null default '',
  status         tender_status not null default 'open',
  awarded_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (budget_max >= budget_min),
  check ((cover_gsm is null) = (cover_bn is null) and (cover_gsm is null) = (cover_en is null)),
  check ((status = 'awarded') = (awarded_at is not null))
);
alter sequence tender_code_seq owned by tenders.code;
create index tenders_company_idx on tenders (company_id, deadline desc);
create index tenders_open_idx on tenders (deadline, id) where status = 'open';

create table tender_finishes (
  tender_id bigint not null references tenders on delete cascade,
  finish_id text not null references finishes,
  position  smallint not null,
  primary key (tender_id, finish_id)
);

-- টেন্ডার খোলার সময় যে ম্যাটেরিয়ালের হিসাব হয়েছিল। প্রেস এটা দেখেই দর দেয়, তাই পরে সূত্র বদলালেও পুরোনো হিসাব থাকে।
create table tender_materials (
  tender_id bigint not null references tenders on delete cascade,
  position  smallint not null,
  key       text not null,
  name_bn   text not null,
  name_en   text not null,
  spec_bn   text not null,
  spec_en   text not null,
  amount    numeric(16, 2) not null default 0 check (amount >= 0),  -- 0 মানে কাজ অনুযায়ী
  unit_bn   text,
  unit_en   text,
  kg        numeric(16, 2) check (kg >= 0),
  primary key (tender_id, position)
);
create index tender_materials_key_idx on tender_materials (key);

-- ---------------------------------------------------------------- দর
create table bids (
  id            bigint generated always as identity primary key,
  tender_id     bigint not null references tenders on delete cascade,
  press_id      uuid not null references presses,
  created_by    uuid references users,
  paper         numeric(12, 2) not null check (paper >= 0),      -- সব দর প্রতি পিস, টাকায়
  print         numeric(12, 2) not null check (print >= 0),
  finish        numeric(12, 2) not null check (finish >= 0),
  delivery      numeric(12, 2) not null check (delivery >= 0),
  unit_price    numeric(14, 2) not null generated always as (paper + print + finish + delivery) stored,
  days          smallint not null check (days between 1 and 365),
  similar_jobs  integer not null default 0 check (similar_jobs >= 0),
  note          text not null default '',
  status        bid_status not null default 'sent',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (paper + print + finish + delivery > 0),
  unique (tender_id, press_id)
);
create index bids_press_idx on bids (press_id);
-- এক টেন্ডারে একজনই কাজ পায়, কোডে ভুল হলেও
create unique index bids_one_winner on bids (tender_id) where status = 'won';

create table questions (
  id          bigint generated always as identity primary key,
  tender_id   bigint not null references tenders on delete cascade,
  press_id    uuid not null references presses,
  body_bn     text not null,
  body_en     text not null,
  answer_bn   text,
  answer_en   text,
  answered_at timestamptz,
  created_at  timestamptz not null default now(),
  check ((answer_bn is null) = (answer_en is null) and (answer_bn is null) = (answered_at is null))
);
create index questions_tender_idx on questions (tender_id);

-- ---------------------------------------------------------------- কে কখন কী করেছে
create table audit_log (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  user_id   uuid references users on delete set null,
  action    text not null,
  entity    text not null,
  entity_id text not null,
  detail    jsonb not null default '{}'
);
create index audit_log_entity_idx on audit_log (entity, entity_id, at desc);

create trigger companies_touch before update on companies for each row execute function touch_updated_at();
create trigger presses_touch   before update on presses   for each row execute function touch_updated_at();
create trigger users_touch     before update on users     for each row execute function touch_updated_at();
create trigger tenders_touch   before update on tenders   for each row execute function touch_updated_at();
create trigger bids_touch      before update on bids      for each row execute function touch_updated_at();
