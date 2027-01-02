-- ক্যালেন্ডার ভেঙে বলা: দেয়াল না ডেস্ক, কত পাতা, টপ শিট, আর প্রতিটা অংশের কাগজ ও রঙ।
-- আগের ক্যালেন্ডার টেন্ডারে এসব লেখা ছিল না, তাই সেগুলোতে ঘরগুলো ফাঁকা থাকে।
alter table tenders
  add column calendar_kind text check (calendar_kind in ('wall', 'desk', 'diary')),
  add column board_mm      numeric(3, 1) check (board_mm > 0),
  add column board_bn      text,
  add column board_en      text,
  add constraint tenders_board_whole check (num_nulls(board_mm, board_bn, board_en) in (0, 3)),
  add constraint tenders_calendar_only check (calendar_kind is null or job_type_id = 'calendar');

-- tenders.leaves, paper_id আর colour_id-এ মোট পাতা আর তারিখের পাতার কাগজ ও রঙ থাকে, তাই তালিকা আর খোঁজা আগের মতোই চলে
create table tender_parts (
  tender_id bigint not null references tenders on delete cascade,
  part      text not null check (part in ('top', 'page')),
  sheets    smallint not null check (sheets between 1 and 400),
  paper_id  text not null references papers,
  colour_id text not null references colours,
  position  smallint not null,
  primary key (tender_id, part),
  check (part <> 'top' or sheets = 1)
);
