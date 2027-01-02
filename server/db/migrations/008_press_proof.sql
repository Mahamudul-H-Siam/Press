-- আগের কাজের ওয়ার্ক অর্ডার আর ব্যাংক অ্যাকাউন্ট। দুটোই press_papers-এর একটা কাগজের বাড়তি তথ্য, তাই ফাইল আর যাচাই আগের মতোই চলে।

-- ওয়ার্ক অর্ডার: কার জন্য, কোন বছর, কত টাকা। যাচাইয়ের পর এখান থেকেই প্রেসের স্ট্যান্ডার্ড হিসাব হয়।
create table press_works (
  paper_id bigint primary key references press_papers on delete cascade,
  client   text not null check (length(client) between 1 and 200),
  year     smallint not null check (year between 1950 and 2100),
  amount   numeric(14, 2) not null check (amount > 0)
);

-- অ্যাকাউন্ট নম্বর আলাদা টেবিলে, যাতে কাগজের তালিকা পড়তে গিয়ে ভুলে কারও কাছে চলে না যায়
create table press_accounts (
  paper_id bigint primary key references press_papers on delete cascade,
  holder   text not null check (length(holder) between 1 and 200),
  number   text not null check (number ~ '^[0-9]{8,20}$')
);
