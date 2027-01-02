-- বক্স আর ব্যাগের দৈর্ঘ্য, প্রস্থ আর উচ্চতা আলাদা ঘরে, কারণ "9 x 5 x 4" লিখলে কোনটা উচ্চতা বোঝা যায় না।
-- আগে দেওয়া টেন্ডারে কোনটা কী লেখা ছিল না, আন্দাজে বসানো হয় না, তাই সেখানে ঘরগুলো ফাঁকা থাকে।
-- size_bn আর size_en-এ এই তিন মাপই এক লাইনে থাকে (দৈর্ঘ্য × প্রস্থ × উচ্চতা), সার্ভার নিজে লেখে।
alter table tenders
  add column box_length numeric(6, 2) check (box_length > 0),
  add column box_width  numeric(6, 2) check (box_width > 0),
  add column box_height numeric(6, 2) check (box_height > 0),
  add column box_unit   text check (box_unit in ('cm', 'inch', 'mm')),
  add constraint tenders_box_whole check (num_nulls(box_length, box_width, box_height, box_unit) in (0, 4)),
  add constraint tenders_box_only check (box_unit is null or job_type_id in ('carton', 'bag'));
