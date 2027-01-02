-- গোপন দর, জমার রসিদ আর প্রেসের যাচাই করা কাগজ।

-- দর নেওয়া চলার সময় এখন কেউ দর দেখে না, তাই আগে থেকে করা বাছাই তুলে দেওয়া হলো
update bids b set status = 'sent' from tenders t
 where t.id = b.tender_id and b.status = 'short' and t.status = 'open' and t.deadline >= bd_today() and t.final_called_at is null;

-- প্রতিবার দর পাঠালে নতুন রসিদ আর সময়। প্রেস আর কোম্পানি দুজনেই একই রসিদ দেখে।
alter table bids
  add column receipt text not null default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  add column sent_at timestamptz not null default now();
update bids set sent_at = created_at;

-- সারি আসে src/data/options.js থেকে
create table doc_kinds (id text primary key, bn text not null, en text not null, sort smallint not null);

-- প্রেস একবার কাগজ দেয়, যাচাই হলে যত কোম্পানিতে দর দেয় সবাই সেটা দেখে
create table press_papers (
  id         bigint generated always as identity primary key,
  press_id   uuid not null references presses on delete cascade,
  kind_id    text not null references doc_kinds,
  detail     text not null check (length(detail) between 1 and 300),  -- কাগজের নম্বর, বা আগের কাজটা কী ছিল
  expires_on date,
  status     application_status not null default 'wait',
  decided_by uuid references users,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'wait') = (decided_at is null))
);
create index press_papers_press_idx on press_papers (press_id);
create index press_papers_waiting_idx on press_papers (id) where status = 'wait';

-- ফাইল আলাদা টেবিলে, যাতে তালিকা আনতে গিয়ে ফাইল পড়তে না হয়
create table press_paper_files (
  paper_id bigint primary key references press_papers on delete cascade,
  mime     text not null check (mime in ('application/pdf', 'image/jpeg', 'image/png')),
  body     bytea not null check (octet_length(body) <= 3145728)
);
