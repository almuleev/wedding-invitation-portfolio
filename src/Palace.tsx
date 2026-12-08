export default function Palace() {
  return <svg className="venue-illustration" viewBox="0 0 640 320" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Дворец торжеств: светлая усадьба с колоннами, садом и фонтаном">
    <ellipse cx="320" cy="289" rx="264" ry="13" fill="#d9cdb9" opacity=".25"/>
    <circle cx="323" cy="145" r="119" fill="#f2eadc" opacity=".55"/>
    <g stroke="#8a7156" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d="M109 159h422v113H109z" fill="#f4eee3"/>
      <path d="m94 158 54-41h344l54 41H94Z" fill="#e5dcc9"/>
      <path d="M109 167h422m-422 94h422M100 272h440v8H100z" fill="#eee3d1"/>
      <path d="M235 118h170v154H235z" fill="#fcf8ef"/>
      <path d="m220 118 100-60 100 60H220Z" fill="#f3e8d5"/>
      <path d="m239 109 81-40 81 40H239Z" stroke="#b69b70"/>
      <path d="M228 119h184v10H228zM228 252h184v9H228z" fill="#e9dcc6"/>
      {[251, 282, 350, 381].map(x => <g key={x}><path d={`M${x - 6} 139h12v105h-12z`} fill="#fffaf0"/><path d={`M${x - 9} 132h18v7h-18zm0 112h18v8h-18z`} fill="#e8dcc5"/><path d={`M${x} 147v89`} stroke="#c5af89" strokeWidth="1"/></g>)}
      <path d="M301 252v-63a19 19 0 0 1 38 0v63" fill="#d7cebb"/>
      <path d="M320 173v79m-19-50h38M289 264h62v8h-62m-11 0h84v8h-84m-16 0h116v8H262"/>
      <circle cx="320" cy="100" r="9" stroke="#b69b70"/>
      {[139, 184, 435, 480].map(x => <g key={x}><path d={`M${x} 238v-38a12 12 0 0 1 24 0v38z`} fill="#dce0d4"/><path d={`M${x + 12} 190v48m-12-26h24m-28 31h32`} stroke="#a48d6e"/></g>)}
      <path d="M126 173h91m206 0h91M236 55h168" stroke="#c8b38f" strokeWidth="1"/>
    </g>
    <g fill="#dce0ce" stroke="#91977c" strokeWidth="1.4" strokeLinejoin="round">
      <path d="M65 269v-66m0 53c-35-1-36-26-16-30-14-18 2-36 16-25 16-15 33 8 18 23 25 4 14 33-18 32Z"/>
      <path d="M575 269v-66m0 53c-35-1-36-26-16-30-14-18 2-36 16-25 16-15 33 8 18 23 25 4 14 33-18 32Z"/>
      <path d="M51 270h28l-4 17H55Zm510 0h28l-4 17h-20Z" fill="#e4d7bf" stroke="#a48d6e"/>
      <path d="M125 278q5-23 17-11 7-25 19-9 12-15 17 20m287 0q5-23 17-11 7-25 19-9 12-15 17 20"/>
    </g>
    <g stroke="#b69b70" strokeWidth="1.4" strokeLinecap="round"><path d="M298 294q22-10 44 0m-36-5q14-7 28 0M320 279v-15m0 5q-12-15-17-1m17 1q12-15 17-1"/><ellipse cx="320" cy="294" rx="31" ry="5" fill="#eee5d3"/></g>
  </svg>;
}
