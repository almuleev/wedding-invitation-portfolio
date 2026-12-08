export default function Theatre() {
  return <svg className="venue-illustration" viewBox="0 0 640 320" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Камерный театр: арочный вход с бордовыми шторами, афишами и фонарями">
    <circle cx="320" cy="150" r="123" fill="#f1e4df" opacity=".55"/>
    <ellipse cx="320" cy="290" rx="251" ry="12" fill="#d9cdb9" opacity=".25"/>
    <g stroke="#8a7156" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d="M139 105h362v173H139z" fill="#f2eade"/>
      <path d="M128 94h384v13H128zm14-11h356v11H142Z" fill="#e1d3bd"/>
      <path d="M200 84q120-62 240 0" fill="#eee2cf"/>
      <path d="M217 81q103-44 206 0" stroke="#b69b70"/>
      <path d="M244 277V168a76 76 0 0 1 152 0v109" fill="#e5d7c3"/>
      <path d="M258 276V169a62 62 0 0 1 124 0v107" fill="#43282b"/>
      <path d="M258 170q32 10 62-49-34-1-50 26Zm124 0q-32 10-62-49 34-1 50 26Z" fill="#722936" stroke="#722936"/>
      <path d="M258 170q12 40 33 55l-8 51h-25zm124 0q-12 40-33 55l8 51h25Z" fill="#722936" stroke="#722936"/>
      <path d="m263 178 16 42m98-42-16 42m-93 7 22-4m60 0 22 4" stroke="#bf9c64"/>
      <path d="M294 276v-61h52v61m-26-61v61" stroke="#c2a876"/>
      <path d="M274 277h92v8h-92m-18 0h128v7H256" fill="#e4d6be"/>
      <path d="M164 151h55v89h-55zm257 0h55v89h-55Z" fill="#e3d7c1"/>
      <path d="M171 158h41v75h-41zm257 0h41v75h-41Z" fill="#fcf7ed"/>
      <path d="m183 199 8-24 8 24m-17 8h19m-17 8h15m-4-42 5 6m242-4q-19 8-8 23t16-19m-17 30h18m-14 8h10" stroke="#9b6b68"/>
      <path d="M228 111h184v28H228z" fill="#722936" stroke="#722936"/>
      <path d="M234 116h172v18H234z" stroke="#c5aa78" strokeWidth=".8"/>
      <path d="M148 258h80m184 0h80M148 270h80m184 0h80M150 116v19m340-19v19" stroke="#c6b28f"/>
    </g>
    <text x="320" y="130" textAnchor="middle" fill="#f3e8d2" fontSize="12" fontFamily="serif" letterSpacing="4">ТЕАТР</text>
    <g stroke="#8a7156" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
      {[111, 529].map(x => <g key={x}><path d={`M${x} 281V168q0-12 ${x < 320 ? 13 : -13}-12`} /><path d={`M${x-10} 166h20l-3 27h-14z`} fill="#eddfbe"/><path d={`M${x-13} 164h26l-13-10zM${x} 193v5m-6 0h12`}/></g>)}
      <path d="M300 61q-6-3-7-11 11-2 20 2-1 14-9 14m-7-10 3 1m5 1 3 1m-8 3 5 1" fill="#c9ad7c"/>
      <path d="M327 53q6-7 17-7 3 15-6 19m-8-10 3-1m5-1 3-1m-8 9q3-4 7-3" fill="#efe4ce"/>
    </g>
    <g stroke="#959979" strokeWidth="1.4" fill="#d9ddc9"><path d="M161 275q-21-26-22-12-22-12-13 9-17 8 2 14h35Zm318 0q21-26 22-12 22-12 13 9 17 8-2 14h-35Z"/><path d="M131 280h32l-4 12h-24zm346 0h32l-4 12h-24Z" fill="#e1d3bb" stroke="#a48d6e"/></g>
  </svg>;
}
