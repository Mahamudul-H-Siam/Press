import { useLang } from '../i18n/Lang';
import { BOX_UNITS, SIDES, boxFrom } from '../lib/box';
import BoxSheet from './BoxSheet';

const KEYS = { length: 'boxLength', width: 'boxWidth', height: 'boxHeight' };
const EXAMPLE = { length: 18, width: 12, height: 5 };

// তিন মাপের তিন ঘর আর একক, পাশে ছবিতে কোনটা কোন দিক
export default function BoxFields({ f, setF }) {
  const { tx, L, n } = useLang();
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const bag = f.type === 'bag';
  return (
    <div className="mb-5 grid items-center gap-6 rounded-card bg-paper-2 p-5 md:grid-cols-2">
      <div>
        <h3>{bag ? tx('ব্যাগের মাপ', 'Bag size') : tx('বক্সের মাপ', 'Box size')}</h3>
        <div className="mt-4 grid grid-cols-2 items-end gap-4">
          {SIDES.map(([k, name]) => <div key={k}><label className="label" htmlFor={`p-${KEYS[k]}`}>{L(name)}</label><input id={`p-${KEYS[k]}`} className="field" inputMode="decimal" value={f[KEYS[k]]} onChange={on(KEYS[k])} placeholder={n(EXAMPLE[k])} maxLength={10} required /></div>)}
          <div><label className="label" htmlFor="p-boxUnit">{tx('কিসে মাপা', 'Measured in')}</label><select id="p-boxUnit" className="field" value={f.boxUnit} onChange={on('boxUnit')}>{BOX_UNITS.map((o) => <option key={o.id} value={o.id}>{L(o)}</option>)}</select></div>
        </div>
      </div>
      <BoxSheet box={boxFrom(f)} />
    </div>
  );
}
