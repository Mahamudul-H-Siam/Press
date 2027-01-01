// হিরোর ছবি: চার রঙের অফসেট মেশিন। বাঁয়ে সাদা কাগজ ঢোকে, ডানে ছাপা শিট বেরোয়।
const I = 'var(--color-ink)';
const B = 'var(--color-blue)';
const D = 'var(--color-blue-dark)';
const H = 'var(--color-hot)';
const Y = 'var(--color-yellow)';
const INKS = ['#39b8f2', H, Y, I];

function Roller({ cx, cy, r, fill, back }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={fill} />
      <g className={`roll ${back ? 'roll-back' : ''}`}>
        <circle cx={cx} cy={cy} r={r} fill="transparent" />
        <path d={`M${cx - r * 0.62} ${cy}h${r * 1.24}M${cx} ${cy - r * 0.62}v${r * 1.24}`} stroke="#fff" strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx={cx} cy={cy} r={r * 0.24} fill="#fff" />
    </g>
  );
}

function Unit({ x, ink }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 400V182q0-26 26-26h98q26 0 26 26v218z" fill={B} />
      <path d="M118 400V156h6q26 0 26 26v218z" fill={D} />
      <path d="M6 392V186q0-22 22-22h80" fill="none" stroke="#8a91ff" strokeWidth="3" />
      <path d="M34 156v-20h66v20z" fill={I} /><path d="M40 120h54v16H40z" fill={ink} stroke={I} strokeWidth="4" />
      <rect x="18" y="186" width="92" height="152" rx="6" fill="#dfe4ff" />
      <Roller cx={64} cy={216} r={20} fill={ink} />
      <Roller cx={64} cy={260} r={24} fill={I} back />
      <Roller cx={64} cy={309} r={25} fill={ink} />
      <circle cx="134" cy="206" r="5" fill={Y} /><circle cx="134" cy="224" r="5" fill={H} /><path d="M128 244h12v34h-12z" fill={I} />
    </g>
  );
}

// ছাপা শিট, ভেতরে ছোট পোস্টার
function Printed({ x, y, w = 120, rot = 0, cls = '', kind = 0 }) {
  const h = w * 0.72;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <g className={cls}>
        <rect width={w} height={h} fill="#fff" />
        {kind === 0 && (<><rect x="8" y="8" width={w - 16} height={h - 16} fill={Y} /><circle cx={w * 0.38} cy={h * 0.5} r={h * 0.26} fill={H} /><circle cx={w * 0.58} cy={h * 0.5} r={h * 0.26} fill={B} /></>)}
        {kind === 1 && (<><rect x="8" y="8" width={w - 16} height={h - 16} fill={B} /><text x={w / 2} y={h * 0.7} textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize={h * 0.5} fill={Y}>ছাপা</text></>)}
        {kind === 2 && (<><rect x="8" y="8" width={w - 16} height={h * 0.5} fill={H} /><path d={`M8 ${h * 0.55 + 4}q${w * 0.25}-${h * 0.4} ${w * 0.45}-${h * 0.1}t${w * 0.55 - 16}-${h * 0.05}v${h * 0.15}z`} fill={B} /><path d={`M10 ${h * 0.76}h${w * 0.6}M10 ${h * 0.87}h${w * 0.4}`} stroke={I} strokeWidth="4" /></>)}
      </g>
    </g>
  );
}

export default function PressMachine({ className = '' }) {
  return (
    <svg viewBox="0 0 1440 440" preserveAspectRatio="xMidYMax slice" className={className} role="img" aria-label="চার রঙের অফসেট মেশিনে সাদা কাগজ ঢুকে ছাপা শিট হয়ে বেরোচ্ছে">
      <defs>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="7" cy="7" r="3.400" fill="var(--color-pink-deep)" />
        </pattern>
      </defs>
      {/* দূরের ছাদ, পানির ট্যাংক আর তার */}
      <path d="M0 400V210h70v-36h96v66h60v-96h110v56h40v-20h120v60h70V160h100v40h70v-70h120v90h60v-44h130v64h70v-96h110v36h64v-16h80v60h70v166z" fill="#ffb1c5" />
      <path d="M96 174v-30h34v30zM262 144v-26h40v26zM716 130v-34h38v34zM1080 154v-28h36v28z" fill="#ffb1c5" />
      <circle cx="770" cy="210" r="188" fill={Y} /><circle cx="770" cy="210" r="188" fill="url(#dots)" opacity=".55" />
      <path d="M0 400h1440v40H0z" fill={I} />
      <path d="M150 400h1180l60 14H190z" fill="#0c0f55" />

      {/* কাগজ ঢোকার দিক */}
      <path d="M96 378h216v22H96z" fill={D} />
      {[...Array(13)].map((_, i) => <path key={i} d={`M${112 + (i % 3) * 2} ${366 - i * 12}h184v10h-184z`} fill={i % 2 ? '#fff' : '#eceefb'} />)}
      <path d="M282 400V176h18v224z" fill={I} /><path d="M276 170h76v16h-76z" fill={H} />
      <path d="M130 206q110-66 236-8l-8 12q-112-54-216 8z" fill="#fff" />

      {/* মেশিনের গা */}
      <path d="M350 346h730v54H350z" fill={I} />
      <path d="M350 338h700v10H350z" fill="#8a91ff" />
      {INKS.map((ink, i) => <Unit key={i} x={372 + i * 168} ink={ink} />)}
      <path d="M356 148h690" stroke={I} strokeWidth="5" />
      {[...Array(8)].map((_, i) => <path key={i} d={`M${362 + i * 97} 148v-0M${362 + i * 97} 120v30`} stroke={I} strokeWidth="4" />)}
      <path d="M356 120h690" stroke={I} strokeWidth="4" />

      {/* ছাপা শিট বেরোনোর দিক */}
      <path d="M1036 400V250q0-40 40-40h116q40 0 40 40v150h-30V262q0-20-20-20h-96q-20 0-20 20v138z" fill={B} />
      <path d="M1202 400V262q0-20-20-20h-10v-32h20q40 0 40 40v150z" fill={D} />
      <path d="M1094 311h219v86h-219z" fill="#c5caf2" />
      {[...Array(8)].map((_, i) => <path key={i} d={`M${1094 + (i % 2) * 3} ${388 - i * 11}h216v9h-216z`} fill={['#fff', Y, '#fff', H][i % 4]} />)}
      <Printed x={1136} y={214} w={126} rot={4} kind={2} />
      <Printed x={1232} y={96} w={136} rot={-12} kind={1} cls="drift" />
      <Printed x={1090} y={22} w={104} rot={9} kind={0} cls="drift" />
      <Printed x={1352} y={250} w={120} rot={14} kind={0} />
    </svg>
  );
}
