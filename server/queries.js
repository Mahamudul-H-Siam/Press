// সাইট যা যা পড়ে, সব এখান দিয়ে যায়। কে কোন রেট দেখবে সেই নিয়মও শুধু এখানেই,
// তাই যার দেখার কথা না তার কাছে সংখ্যাটা পাঠানোই হয় না।
const two = (bn, en) => `json_build_object('bn', ${bn}, 'en', ${en})`;
// বাছাই করা প্রেসকে ডাকার পর আর দর নেওয়া হয় না
export const OPEN = `(t.status = 'open' and t.deadline >= bd_today() and t.final_called_at is null)`;

// প্রেসের স্ট্যান্ডার্ড যা থেকে হিসাব হয়: শুধু যাচাই করা আর মেয়াদ থাকা কাগজ। হিসাব আর একই নিয়মের অন্য রূপ src/lib/standard.js-এ।
const FACTS = `(select json_build_object(
           'kinds', coalesce(json_agg(distinct d.kind_id order by d.kind_id), '[]'),
           'big', (max(w.amount) filter (where w.year >= extract(year from bd_today()) - 5))::float8,
           'from', min(w.year))
      from press_papers d left join press_works w on w.paper_id = d.id
     where d.press_id = p.id and d.status = 'ok' and (d.expires_on is null or d.expires_on >= bd_today()))`;

// $1 ভূমিকা, $2 কোম্পানি, $3 যাচাই হওয়া প্রেস। এই তিনটা সব কোয়েরির প্রথমে থাকে।
const who = (v) => [v.role, v.companyId, v.pressOk ? v.pressId : null];
// বাজেট দেখে: অ্যাডমিন, কাজটা যার, আর যাচাই হওয়া প্রেস (খোলা কাজে বা যেখানে সে দর দিয়েছে)
const SEES_BUDGET = `($1::text = 'admin' or t.company_id = $2::uuid or ($3::uuid is not null and (${OPEN} or exists (select 1 from bids m where m.tender_id = t.id and m.press_id = $3::uuid))))`;
// দর নেওয়া শেষ হওয়ার আগে একটা দর শুধু সেই প্রেসই দেখে। কোম্পানি আর অ্যাডমিনও তখন দেখে না, তাই কারও দর ফাঁস হয় না।
// শেষ হলে: অ্যাডমিন, কাজটা যার, আর যে প্রেস দরটা দিয়েছে
const SEES_BID = `(b.press_id = $3::uuid or (not ${OPEN} and ($1::text = 'admin' or t.company_id = $2::uuid)))`;
// কয়টা দর এসেছে: দর চলার সময় শুধু অ্যাডমিন আর কাজটা যার, কারণ কম দর পড়েছে জানলে প্রেস দাম বাড়িয়ে দিতে পারে
const SEES_COUNT = `(not ${OPEN} or $1::text = 'admin' or t.company_id = $2::uuid)`;
// অফিসে কবে কোথায় যেতে হবে দেখে: অ্যাডমিন, কাজটা যার, আর শুধু বাছাই হওয়া প্রেস
const SEES_FINAL = `($1::text = 'admin' or t.company_id = $2::uuid or exists (select 1 from bids m where m.tender_id = t.id and m.press_id = $3::uuid and m.status in ('short', 'won')))`;

const TENDER = `
  select t.id::text as row, t.code as id, t.job_type_id as type, ${two('t.title_bn', 't.title_en')} as title,
         c.slug as "buyerId", ${two('c.name_bn', 'c.name_en')} as buyer, c.status = 'approved' as verified,
         t.district_id as place, t.quantity as qty, t.unit_id as unit, ${two('t.size_bn', 't.size_en')} as size,
         t.paper_id as paper, t.colour_id as colors, t.proof_id as proof, t.leaves, t.same_pages as same, t.repeat_key as item,
         case when t.cover_gsm is not null then json_build_object('gsm', t.cover_gsm, 'name', ${two('t.cover_bn', 't.cover_en')}) end as cover,
         case when t.box_unit is not null then json_build_object('length', t.box_length::float8, 'width', t.box_width::float8, 'height', t.box_height::float8, 'unit', t.box_unit) end as box,
         t.calendar_kind as kind,
         (select coalesce(json_agg(json_build_object('part', s.part, 'sheets', s.sheets, 'paper', s.paper_id, 'colors', s.colour_id) order by s.position), '[]') from tender_parts s where s.tender_id = t.id) as parts,
         case when t.board_mm is not null then json_build_object('mm', t.board_mm::float8, 'size', ${two('t.board_bn', 't.board_en')}) end as board,
         case when t.note_en = '' and t.note_bn = '' then '""'::json else ${two('t.note_bn', 't.note_en')} end as note,
         to_char(t.deadline, 'YYYY-MM-DD') as deadline, t.status::text as status, t.tier,
         case when ${SEES_BUDGET} then t.budget_min::float8 end as min,
         case when ${SEES_BUDGET} then t.budget_max::float8 end as max,
         t.budget_max is null as "noBudget", t.source_url as source, t.final_called_at is not null as called,
         case when t.final_called_at is not null and ${SEES_FINAL} then json_build_object('on', to_char(t.final_on, 'YYYY-MM-DD'), 'place', t.final_place, 'papers', t.final_papers) end as final,
         case when ${SEES_COUNT} then (select count(*)::int from bids x where x.tender_id = t.id) end as "bidCount",
         (select coalesce(json_agg(f.finish_id order by f.position), '[]') from tender_finishes f where f.tender_id = t.id) as finishes,
         (select coalesce(json_agg(json_build_object('key', m.key, 'name', ${two('m.name_bn', 'm.name_en')}, 'spec', ${two('m.spec_bn', 'm.spec_en')},
                  'amount', m.amount::float8, 'unit', case when m.unit_en is not null then ${two('m.unit_bn', 'm.unit_en')} end, 'kg', m.kg::float8) order by m.position), '[]')
            from tender_materials m where m.tender_id = t.id) as materials,
         (select count(*)::int from tender_pictures x where x.tender_id = t.id) as "pictureCount",
         case when ${SEES_BUDGET} then (select coalesce(json_agg(json_build_object('id', x.id, 'name', x.name, 'width', x.width, 'height', x.height, 'bytes', x.bytes) order by x.id), '[]')
            from tender_pictures x where x.tender_id = t.id) else '[]' end as pictures
    from tenders t join companies c on c.id = t.company_id`;

const BID = `
  select t.code || '-' || p.slug as id, t.code as tender, p.slug as press,
         b.paper::float8 as paper, b.print::float8 as print, b.finish::float8 as finish, b.delivery::float8 as delivery,
         b.days, b.similar_jobs as similar, b.note, b.status::text as status, b.receipt, to_char(b.sent_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD HH24:MI') as sent,
         json_build_object('id', p.slug, 'name', ${two('p.name_bn', 'p.name_en')}, 'place', ${two('p.address_bn', 'p.address_en')}, 'machine', ${two('p.machine_bn', 'p.machine_en')}, 'tier', p.tier, 'facts', ${FACTS}) as by
    from bids b join tenders t on t.id = b.tender_id join presses p on p.id = b.press_id
   where ${SEES_BID}`;

// কে প্রশ্ন করেছে সেটা কাউকে জানানো হয় না, নাহলে কোন কোন প্রেস দর দিচ্ছে বোঝা যেত। $1 যে প্রেস দেখছে।
const QUESTION = `
  select q.id, t.code as tender, coalesce(q.press_id = $1::uuid, false) as mine, ${two('q.body_bn', 'q.body_en')} as q,
         case when q.answer_en is null then '""'::json else ${two('q.answer_bn', 'q.answer_en')} end as a
    from questions q join tenders t on t.id = q.tender_id`;

// টেন্ডারের ছবি বাজেটের মতোই: অ্যাডমিন, কাজটা যার, আর যাচাই হওয়া প্রেস দেখে। অন্যরা শুধু জানে কয়টা আছে।
export const pictureFor = async (db, v, id, preview = false) => (await db.query(
  `select x.file_key as key, x.mime ${preview ? ', s.body' : ''} from tender_pictures x join tenders t on t.id = x.tender_id ${preview ? 'join tender_picture_previews s on s.picture_id = x.id' : ''}
    where x.id = $4 and ${SEES_BUDGET}`, [...who(v), id]))[0];

const strip = (t) => { delete t.row; return t; };

// এক পাতা করে। next থাকলে সেটা cursor হিসেবে পাঠালে পরের পাতা আসে।
export async function listTenders(db, v, { company, cursor, limit }) {
  const at = cursor?.match(/^(\d{4}-\d{2}-\d{2})_(\d{1,18})$/);
  const rows = company
    ? await db.query(`${TENDER} where c.slug = $4 and ($5::date is null or (t.deadline, t.id) < ($5::date, $6::bigint)) order by t.deadline desc, t.id desc limit $7`,
      [...who(v), company, at?.[1] ?? null, at?.[2] ?? null, limit + 1])
    : await db.query(`${TENDER} where ${OPEN} and ($4::date is null or (t.deadline, t.id) > ($4::date, $5::bigint)) order by t.deadline, t.id limit $6`,
      [...who(v), at?.[1] ?? null, at?.[2] ?? null, limit + 1]);
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  const next = rows.length > limit ? `${last.deadline}_${last.row}` : null;
  return { tenders: page.map(strip), next };
}

export async function oneTender(db, v, code) {
  const [t] = await db.query(`${TENDER} where t.code = $4`, [...who(v), code]);
  if (!t) return null;
  const bids = await db.query(`${BID} and t.code = $4 order by b.id`, [...who(v), code]);
  const questions = await db.query(`${QUESTION} where t.code = $2 order by q.id`, [v.pressId, code]);
  return { tender: strip(t), bids, questions };
}

// নিজের ড্যাশবোর্ডের সব: কোম্পানির সব টেন্ডার, প্রেস যেগুলোতে দর দিয়েছে, বা Press-এর দল যেগুলো চালায়
export async function myWork(db, v) {
  const mine = v.role === 'admin' ? 't.source_url is not null' : v.role === 'buyer' ? 't.company_id = $2::uuid' : 'exists (select 1 from bids m where m.tender_id = t.id and m.press_id = $3::uuid)';
  const tenders = await db.query(`${TENDER} where ${mine} order by t.deadline desc, t.id desc`, who(v));
  const bids = await db.query(`${BID} and ${mine} order by b.id`, who(v));
  const questions = v.role === 'press' ? [] : await db.query(`${QUESTION} where ($2::text = 'admin' and t.source_url is not null) or t.company_id = $3::uuid order by q.id`, [v.pressId, v.role, v.companyId]);
  return { tenders: tenders.map(strip), bids, questions };
}

// সবার দেখার তালিকা: অন্তত একটা টেন্ডার আছে আর যাচাইয়ে বাদ পড়েনি
export const listCompanies = (db) => db.query(
  `select c.slug as id, ${two('c.name_bn', 'c.name_en')} as name, ${two('c.about_bn', 'c.about_en')} as does, c.district_id as place, c.managed, count(t.id)::int as count
     from companies c join tenders t on t.company_id = c.id where c.status <> 'rejected'
    group by c.id order by c.created_at, c.slug`);

export async function me(db, v) {
  if (v.role === 'buyer') {
    const [company] = await db.query(
      `select slug as id, ${two('name_bn', 'name_en')} as name, ${two('about_bn', 'about_en')} as does, district_id as place, status::text as status from companies where id = $1`, [v.companyId]);
    return { role: v.role, company, press: null };
  }
  if (v.role === 'press') {
    const [press] = await db.query(
      `select p.slug as id, ${two('p.name_bn', 'p.name_en')} as name, ${two('p.address_bn', 'p.address_en')} as place, ${two('p.machine_bn', 'p.machine_en')} as machine,
              p.tier, p.jobs_done as jobs, p.since_year as since, p.status::text as status, ${FACTS} as facts,
              (select coalesce(json_agg(${two('m.name_bn', 'm.name_en')} order by m.position), '[]') from press_machines m where m.press_id = p.id) as machines,
              (select coalesce(json_agg(j.job_type_id), '[]') from press_job_types j where j.press_id = p.id) as types,
              (select coalesce(json_agg(f.finish_id), '[]') from press_finishes f where f.press_id = p.id) as finishes,
              (select a.status::text from applications a where a.press_id = p.id order by a.id desc limit 1) as request
         from presses p where p.id = $1`, [v.pressId]);
    return { role: v.role, company: null, press };
  }
  return { role: v.role, company: null, press: null };
}

// যাচাইয়ের তালিকা: অপেক্ষায় থাকা সব, তারপর শেষ ৫০টা সিদ্ধান্ত
export const listApplications = (db) => db.query(
  `select a.id, a.kind::text as kind, a.target_tier as tier, a.status::text as status,
          case when c.id is not null then ${two('c.name_bn', 'c.name_en')} else ${two('p.name_bn', 'p.name_en')} end as name,
          coalesce(c.trade_licence, p.trade_licence) as license,
          case when p.id is not null then ${two('p.address_bn', 'p.address_en')} else ${two('d.bn', 'd.en')} end as place,
          case when p.id is not null then ${two('p.machine_bn', 'p.machine_en')} end as machine,
          (select coalesce('+' || u.phone, u.email) from users u where u.company_id = a.company_id or u.press_id = a.press_id order by u.created_at limit 1) as contact
     from applications a
     left join companies c on c.id = a.company_id left join districts d on d.id = c.district_id
     left join presses p on p.id = a.press_id
    where a.status = 'wait' or a.id in (select id from applications where status <> 'wait' order by decided_at desc limit 50)
    order by (a.status = 'wait') desc, a.id`);

// ---- প্রেসের প্রোফাইল, কাগজ আর কাজের ইতিহাস
// পুরো অ্যাকাউন্ট নম্বর শুধু প্রেস নিজে আর অ্যাডমিন পায় (full)। কোম্পানি পায় শেষ চার সংখ্যা।
const paper = (full) => `select d.id::int as id, d.kind_id as kind, d.detail, to_char(d.expires_on, 'YYYY-MM-DD') as expires, d.status::text as status,
         (select json_build_object('client', w.client, 'year', w.year, 'amount', w.amount::float8) from press_works w where w.paper_id = d.id) as work,
         (select json_build_object('holder', a.holder, 'last', right(a.number, 4)${full ? ", 'number', a.number" : ''}) from press_accounts a where a.paper_id = d.id) as account,
         exists (select 1 from press_paper_files f where f.paper_id = d.id) as file
    from press_papers d`;
export const myPapers = (db, pressId) => db.query(`${paper(true)} where d.press_id = $1 order by d.id desc`, [pressId]);

// দর নেওয়া শেষ হয়েছে এমন কোনো কাজে এই প্রেস এই কোম্পানিকে দর দিয়েছে। $1 প্রেস, $2 কোম্পানি
const BID_OPENED = `exists (select 1 from bids b join tenders t on t.id = b.tender_id where b.press_id = $1::uuid and t.company_id = $2::uuid and not ${OPEN})`;

export async function pressProfile(db, v, slug) {
  const [p] = await db.query(
    `select p.id as row, p.slug as id, ${two('p.name_bn', 'p.name_en')} as name, ${two('p.address_bn', 'p.address_en')} as place, p.tier, p.jobs_done as jobs, p.since_year as since, p.status = 'approved' as checked, ${FACTS} as facts,
            (select coalesce(json_agg(${two('m.name_bn', 'm.name_en')} order by m.position), '[]') from press_machines m where m.press_id = p.id) as machines,
            (select coalesce(json_agg(j.job_type_id), '[]') from press_job_types j where j.press_id = p.id) as types,
            (select coalesce(json_agg(f.finish_id), '[]') from press_finishes f where f.press_id = p.id) as finishes,
            ${two('p.machine_bn', 'p.machine_en')} as machine
       from presses p where p.slug = $1`, [slug]);
  if (!p) return null;
  const { row, machine, ...out } = p;
  if (v.role === 'press' && v.pressId !== row) return null;
  let files = v.role !== 'buyer';
  if (!files) {
    const [see] = await db.query(`select ${BID_OPENED} as ok`, [row, v.companyId]);
    files = see.ok && v.status === 'approved';
    if (!see.ok && v.status !== 'approved') return null;
  }
  // যাচাই হয়নি এমন কাগজ কোম্পানিকে দেখানো হয় না
  const papers = await db.query(`${paper(false)} where d.press_id = $1 and d.status = 'ok' order by d.id desc`, [row]);
  // Press-এ পাওয়া কাজ ডাটাবেজ থেকেই আসে, তাই বানিয়ে লেখা যায় না। রেট এখানে থাকে না।
  const works = await db.query(
    `select t.code as id, ${two('t.title_bn', 't.title_en')} as title, ${two('c.name_bn', 'c.name_en')} as buyer, t.quantity as qty, t.unit_id as unit, to_char(t.awarded_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD') as on
       from bids b join tenders t on t.id = b.tender_id join companies c on c.id = t.company_id
      where b.press_id = $1 and b.status = 'won' order by t.awarded_at desc, t.id desc limit 30`, [row]);
  const [{ n }] = await db.query(`select count(*)::int as n from bids where press_id = $1 and status = 'won'`, [row]);
  return { ...out, machines: out.machines.length ? out.machines : [machine], papers: papers.map((x) => ({ ...x, file: x.file && files && (x.kind !== 'bank' || v.role !== 'buyer') })), works, won: n };
}

// কাগজের ফাইল খোলে: যার কাগজ, অ্যাডমিন, আর যে যাচাই করা কোম্পানি এই প্রেসের দর খুলতে পেরেছে। ব্যাংকের কাগজে পুরো নম্বর থাকে, তাই কোম্পানি সেটা খোলে না।
export async function canOpenPaper(db, v, id) {
  const [d] = await db.query('select press_id as press, kind_id as kind, status::text as status from press_papers where id = $1', [id]);
  if (!d) return false;
  if (v.role === 'admin' || v.pressId === d.press) return true;
  if (v.role !== 'buyer' || v.status !== 'approved' || d.status !== 'ok' || d.kind === 'bank') return false;
  return (await db.query(`select ${BID_OPENED} as ok`, [d.press, v.companyId]))[0].ok;
}

// যাচাইয়ের কাগজ: অপেক্ষায় থাকা সব, তারপর শেষ ৩০টা সিদ্ধান্ত
export const listChecks = (db) => db.query(
  `select x.*, p.slug as press, ${two('p.name_bn', 'p.name_en')} as name from (${paper(true)}) x join press_papers o on o.id = x.id join presses p on p.id = o.press_id
    where o.status = 'wait' or o.id in (select id from press_papers where decided_by is not null order by decided_at desc limit 30)
    order by (o.status = 'wait') desc, o.decided_at desc nulls first, o.id`);
