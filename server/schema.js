// অনুরোধের গঠন যাচাইয়ের ছোট ছোট টুকরো (JSON Schema)
export const text = (max, min = 1) => ({ type: 'string', minLength: min, maxLength: max });
export const ids = (list) => ({ type: 'array', uniqueItems: true, maxItems: list.length, items: { enum: list.map((x) => x.id) } });
export const obj = (properties, optional = []) => ({
  type: 'object', additionalProperties: false, properties, required: Object.keys(properties).filter((k) => !optional.includes(k)),
});
// দুই পাশের ফাঁকা আর PostgreSQL-এ রাখা যায় না এমন শূন্য বাইট বাদ
export const clean = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v.replaceAll('\0', '').trim() : v]));
