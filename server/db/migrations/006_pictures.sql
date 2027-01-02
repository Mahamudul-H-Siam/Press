-- টেন্ডারের ছবি। কোম্পানি যে ছবি দেয় সেটাই ছাপা হয়, তাই 5K-এর ছোট ছবি ডাটাবেজও নেয় না।
create table tender_pictures (
  id         bigint generated always as identity primary key,
  tender_id  bigint not null references tenders on delete cascade,
  file_key   text not null unique,                                       -- আসল ফাইল ছবির স্টোরেজে এই নামে থাকে
  name       text not null check (length(name) between 1 and 200),
  mime       text not null check (mime in ('image/jpeg', 'image/png')),
  width      integer not null check (width > 0),
  height     integer not null check (height > 0),
  bytes      integer not null check (bytes between 1 and 41943040),
  created_by uuid references users,
  created_at timestamptz not null default now(),
  constraint tender_pictures_5k check (greatest(width, height) >= 5120)
);
create index tender_pictures_tender_idx on tender_pictures (tender_id, id);

-- পাতায় দেখানোর ছোট কপি, যাতে তালিকা দেখতে বড় ফাইল নামাতে না হয়
create table tender_picture_previews (
  picture_id bigint primary key references tender_pictures on delete cascade,
  body       bytea not null check (octet_length(body) <= 1048576)
);
