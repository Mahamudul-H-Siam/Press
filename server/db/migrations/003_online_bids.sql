-- অন্য কোম্পানির সাইটের টেন্ডারেও এখন এখানেই দর দেওয়া যায়, তাই সেগুলো সাধারণ টেন্ডারের সাথে থাকে।
-- আগের শুধু-লিংকের তালিকায় নমুনা ছাড়া কিছু না থাকলে টেবিলটা বাদ যায়, কেউ কিছু যোগ করে থাকলে থেকে যায়।
delete from listings where source_url like 'https://example.com/#%';
do $$ begin
  if not exists (select 1 from listings) then drop table listings; end if;
end $$;

-- যে কোম্পানির নিজের অ্যাকাউন্ট নেই, তার টেন্ডার Press-এর দল চালায়
alter table companies add column managed boolean not null default false;
create unique index companies_managed_name on companies (lower(name_en)) where managed;

alter table tenders
  add column source_url      text check (source_url ~ '^https?://' and length(source_url) <= 2000),
  -- দর শেষে বাছাই করা প্রেসকে অফিসে ডাকা: কবে, কোথায়, কী কী কাগজ নিয়ে
  add column final_called_at timestamptz,
  add column final_on        date,
  add column final_place     text,
  add column final_papers    text,
  alter column budget_min drop not null,
  alter column budget_max drop not null,
  add constraint tenders_budget_known check ((budget_min is null) = (budget_max is null) and (budget_max is not null or source_url is not null)),
  add constraint tenders_final_whole check (num_nulls(final_called_at, final_on, final_place, final_papers) in (0, 4));
