-- কোম্পানির নিজের ওয়েবসাইটে দেওয়া ছাপার টেন্ডার। এখানে শুধু খবর আর মূল লিংক থাকে, দর জমা হয় কোম্পানির সাইটেই।
create table listings (
  id          bigint generated always as identity primary key,
  company_bn  text not null check (length(company_bn) between 1 and 200),
  company_en  text not null check (length(company_en) between 1 and 200),
  title_bn    text not null check (length(title_bn) between 1 and 200),
  title_en    text not null check (length(title_en) between 1 and 200),
  detail_bn   text not null default '',
  detail_en   text not null default '',
  job_type_id text not null references job_types,
  district_id text references districts,      -- নোটিশে না লেখা থাকলে ফাঁকা
  deadline    date not null,
  source_url  text not null check (source_url ~ '^https?://' and length(source_url) <= 2000),
  created_by  uuid references users,
  removed_at  timestamptz,                    -- সরালে সারি থাকে, শুধু আর দেখানো হয় না
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index listings_open_idx on listings (deadline, id) where removed_at is null;
-- এক লিংকে কোম্পানির অনেক টেন্ডার থাকতে পারে, কিন্তু একই টেন্ডার দুবার না
create unique index listings_once on listings (md5(source_url), lower(title_en), deadline) where removed_at is null;

create trigger listings_touch before update on listings for each row execute function touch_updated_at();
