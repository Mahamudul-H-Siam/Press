// প্রতিটা কাজের ধরনের জন্য দুই রঙের রিসো ধাঁচের ছবি। আলো বাঁ দিক থেকে।
const I = 'var(--color-ink)';
const B = 'var(--color-blue)';
const D = 'var(--color-blue-dark)';
const H = 'var(--color-hot)';
const Y = 'var(--color-yellow)';
const W = '#fff';
const G = '#dfe1f3';

const shapes = {
  carton: (
    <>
      <path d="M52 138h150l22 10H74z" fill={I} opacity=".16" />
      <path d="M62 48h74v92H62z" fill={B} />
      <path d="M136 48l34-16v92l-34 16z" fill={D} />
      <path d="M62 48l34-16h74l-34 16z" fill="#6a73ff" />
      <circle cx="99" cy="88" r="25" fill={Y} />
      <circle cx="91" cy="81" r="3.5" fill={I} /><circle cx="106" cy="84" r="3.5" fill={I} /><circle cx="97" cy="97" r="3.5" fill={I} />
      <path d="M72 122h54v7H72z" fill={W} />
      <path d="M170 88h38v52h-38z" fill={H} /><path d="M208 88l16-8v52l-16 8z" fill="#c8134f" /><path d="M170 88l16-8h38l-16 8z" fill="#ff8fae" />
      <path d="M178 104h22v5h-22zM178 114h14v5h-14z" fill={W} />
    </>
  ),
  syrup: (
    <>
      <path d="M52 138h150l22 10H74z" fill={I} opacity=".16" />
      <path d="M62 48h74v92H62z" fill={B} />
      <path d="M136 48l34-16v92l-34 16z" fill={D} />
      <path d="M62 48l34-16h74l-34 16z" fill="#6a73ff" />
      <circle cx="99" cy="88" r="25" fill={Y} />
      <path d="M99 74v28M85 88h28" stroke={H} strokeWidth="9" />
      <path d="M72 122h54v7H72z" fill={W} />
      <path d="M170 88h38v52h-38z" fill={H} /><path d="M208 88l16-8v52l-16 8z" fill="#c8134f" /><path d="M170 88l16-8h38l-16 8z" fill="#ff8fae" />
      <path d="M178 104h22v5h-22zM178 114h14v5h-14z" fill={W} />
    </>
  ),
  book: (
    <>
      <path d="M44 138h154l18 10H62z" fill={I} opacity=".16" />
      <path d="M52 118h132v20H52z" fill={H} /><path d="M58 122h126v12H58z" fill={W} /><path d="M58 126h126M58 130h126" stroke={G} strokeWidth="1.5" />
      <path d="M62 98h128v20H62z" fill={Y} /><path d="M68 102h122v12H68z" fill={W} /><path d="M68 106h122M68 110h122" stroke={G} strokeWidth="1.5" />
      <path d="M84 26h70l10 6v66H84z" fill={D} /><path d="M84 26h70v68H84z" fill={B} /><path d="M84 26h9v68h-9z" fill={I} />
      <text x="123" y="76" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="42" fill={Y}>ক</text>
    </>
  ),
  calendar: (
    <>
      <path d="M50 140h142l16 9H66z" fill={I} opacity=".16" />
      <path d="M58 40h128l12 100H46z" fill={I} />
      <path d="M58 36h128v98H58z" fill={W} />
      <path d="M58 36h128v42H58z" fill={H} /><circle cx="158" cy="56" r="12" fill={Y} /><path d="M58 78c22-26 38-20 54-6s30 8 42 6z" fill={B} />
      {[0, 1, 2, 3, 4, 5, 6].map((x) => [0, 1, 2].map((y) => (
        <rect key={`${x}${y}`} x={67 + x * 16.5} y={87 + y * 15} width="10" height="9" fill={x === 5 ? H : G} />
      )))}
      {[...Array(9)].map((_, i) => <path key={i} d={`M${68 + i * 13.5} 29v13`} stroke={I} strokeWidth="3.5" strokeLinecap="round" />)}
    </>
  ),
  leaflet: (
    <>
      <path d="M44 136l60 6 48-4 46 8H70z" fill={I} opacity=".16" />
      <path d="M48 40l48 12v88l-48-12z" fill={W} /><path d="M96 52l46-14v88l-46 14z" fill={G} /><path d="M142 38l50 12v88l-50-12z" fill={W} />
      <path d="M48 40l48 12v36L48 76z" fill={H} /><path d="M96 52l46-14v88l-46 14z" fill={B} /><circle cx="119" cy="84" r="15" fill={Y} />
      <path d="M150 54l34 8v8l-34-8zM150 72l34 8v4l-34-8zM150 82l34 8v4l-34-8zM150 92l22 5v4l-22-5z" fill={I} />
      <path d="M56 90l32 8v4l-32-8zM56 100l32 8v4l-32-8zM56 110l20 5v4l-20-5z" fill={I} />
    </>
  ),
  cheque: (
    <>
      <path d="M40 132h158l18 10H58z" fill={I} opacity=".16" />
      <path d="M44 66h150v66H44z" fill={D} /><path d="M50 58h150v66H50z" fill={W} /><path d="M50 58h22v66H50z" fill={B} />
      <path d="M72 58v66" stroke={I} strokeWidth="1.5" strokeDasharray="3 3" />
      <path d="M80 92q8-12 16 0t16 0 16 0 16 0 16 0 16 0M80 98q8-12 16 0t16 0 16 0 16 0 16 0 16 0" fill="none" stroke="var(--color-pink-deep)" strokeWidth="1.5" />
      <path d="M80 68h44v6H80zM80 80h72v3H80z" fill={I} /><path d="M160 66h32v13h-32z" fill={Y} />
      <path d="M150 108c8-10 10 4 16-3s8 2 18-3" fill="none" stroke={B} strokeWidth="2" />
      <path d="M80 115h5v4h-5zM89 115h9v4h-9zM102 115h4v4h-4zM110 115h12v4h-12zM126 115h5v4h-5z" fill={I} />
    </>
  ),
  label: (
    <>
      <path d="M70 138l60 8 50-8 20 8H88z" fill={I} opacity=".14" />
      <path d="M96 20c-20 10-14 22-14 30M150 16c16 10 14 24 10 34" fill="none" stroke={I} strokeWidth="2" />
      <g transform="rotate(-9 82 90)"><path d="M52 54l14-12h32l14 12v84H52z" fill={B} /><circle cx="82" cy="54" r="5" fill={W} /><path d="M52 108h60v30H52z" fill={W} /><path d="M60 114v16M65 114v16M71 114v16M75 114v16M82 114v16M88 114v16M92 114v16M100 114v16" stroke={I} strokeWidth="2.5" /><circle cx="82" cy="82" r="14" fill={Y} /></g>
      <g transform="rotate(8 160 92)"><path d="M132 56l14-12h28l14 12v82h-56z" fill={H} /><circle cx="160" cy="57" r="5" fill={W} /><path d="M142 78h36v6h-36zM142 90h36v6h-36zM142 102h22v6h-22z" fill={W} /></g>
    </>
  ),
  stationery: (
    <>
      <path d="M52 140h132l18 8H70z" fill={I} opacity=".16" />
      <path d="M66 34h92v106H66z" fill={D} /><path d="M60 28h92v106H60z" fill={W} /><path d="M60 28h92v18H60z" fill={B} />
      <path d="M100 56v16M92 64h16" stroke={H} strokeWidth="6" /><path d="M70 84h72M70 96h72M70 108h72M70 120h44" stroke={G} strokeWidth="3" />
      <g transform="rotate(34 176 88)"><path d="M170 40h13v76h-13z" fill={Y} /><path d="M178 40h5v76h-5z" fill="#e8b91f" /><path d="M170 116h13l-6.500 15z" fill={I} /><path d="M170 34h13v10h-13z" fill={H} /></g>
    </>
  ),
  banner: (
    <>
      <path d="M40 142h160l14 7H52z" fill={I} opacity=".16" />
      <path d="M44 24h6v120h-6zM190 24h6v120h-6z" fill={I} />
      <path d="M50 36q70 9 140 0v68q-70 9-140 0z" fill={H} /><path d="M50 84q70 9 140 0v20q-70 9-140 0z" fill={B} />
      <circle cx="80" cy="62" r="15" fill={Y} /><path d="M106 52h68v10h-68zM106 68h44v7h-44z" fill={W} />
      <path d="M45 36h8M45 104h8M187 36h8M187 104h8" stroke={Y} strokeWidth="4" />
    </>
  ),
  bag: (
    <>
      <path d="M62 140h110l26 8H80z" fill={I} opacity=".16" />
      <path d="M98 54c0-34 36-34 36 0" fill="none" stroke={I} strokeWidth="4" />
      <path d="M72 50h86v90H72z" fill={Y} /><path d="M158 50l22-8v90l-22 8z" fill="#e8b91f" /><path d="M158 50l22-8-8 52z" fill="#f6ca3a" />
      <path d="M88 132c0-36 18-52 54-52 0 36-20 52-54 52z" fill={B} /><path d="M90 130c12-20 24-32 42-42" stroke={Y} strokeWidth="2.500" fill="none" />
      <path d="M104 54c0-34 36-34 36 0" fill="none" stroke={H} strokeWidth="4" />
    </>
  ),
};

export default function JobArt({ type, className = '' }) {
  return (
    <svg viewBox="20 8 208 148" className={className} aria-hidden="true">
      {shapes[type] ?? shapes.leaflet}
    </svg>
  );
}
