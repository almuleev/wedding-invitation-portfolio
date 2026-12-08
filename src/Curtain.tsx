/** Draped fabric: every shaded pleat follows the cloth towards the side tieback. */
export default function Curtain({ right = false }: { right?: boolean }) {
  const id = right ? 'drape-right' : 'drape-left';
  const top = right ? 338 : 350;
  const gatherX = right ? 74 : 78;
  const gatherY = right ? 554 : 544;
  const hem = right ? 169 : 181;
  const shape = right
    ? 'M0 0H338C334 168 292 332 217 439C174 490 129 532 74 554C91 648 138 781 169 920H0Z'
    : 'M0 0H350C348 148 311 310 233 420C191 479 138 521 78 544C83 622 129 766 181 920H0Z';
  const upper = [0, .165, .33, .495, .66, .825, 1];
  const lower = [0, .2, .4, .6, .8, 1];

  function upperFold(from: number, to: number) {
    const a = from * top;
    const b = to * top;
    const endA = from * gatherX;
    const endB = to * gatherX;
    return `M${a} 0C${a} 158 ${a * .72 + endA * .28} 365 ${endA} ${gatherY}L${endB} ${gatherY}C${b * .72 + endB * .28} 365 ${b} 158 ${b} 0Z`;
  }
  function lowerFold(from: number, to: number) {
    const a = from * gatherX;
    const b = to * gatherX;
    const endA = from * hem;
    const endB = to * hem;
    return `M${a} ${gatherY}C${a + 9} 660 ${endA - 12} 818 ${endA} 920H${endB}C${endB - 12} 818 ${b + 9} 660 ${b} ${gatherY}Z`;
  }

  return <svg className={`curtain ${right ? 'curtain-right' : 'curtain-left'}`} viewBox="0 0 360 900" preserveAspectRatio="none" shapeRendering="geometricPrecision" aria-hidden="true">
    <defs>
      <clipPath id={`${id}-clip`}><path d={shape}/></clipPath>
      <linearGradient id={`${id}-base`}><stop stopColor="#300b17"/><stop offset=".35" stopColor="#642838"/><stop offset=".7" stopColor="#54202f"/><stop offset="1" stopColor="#380b18"/></linearGradient>
      <linearGradient id={`${id}-pleat`}><stop stopColor="#300b17"/><stop offset=".22" stopColor="#542030"/><stop offset=".48" stopColor="#8b3946"/><stop offset=".64" stopColor="#782d3a"/><stop offset=".84" stopColor="#46131f"/><stop offset="1" stopColor="#300b17"/></linearGradient>
      <linearGradient id={`${id}-tail`}><stop stopColor="#300b17"/><stop offset=".3" stopColor="#722533"/><stop offset=".52" stopColor="#8b3946"/><stop offset=".75" stopColor="#5c1e2d"/><stop offset="1" stopColor="#300b17"/></linearGradient>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#19050c" stopOpacity=".12"/><stop offset=".32" stopColor="#19050c" stopOpacity="0"/><stop offset=".61" stopColor="#19050c" stopOpacity=".23"/><stop offset="1" stopColor="#19050c" stopOpacity=".05"/></linearGradient>
      <linearGradient id={`${id}-tie`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#300b17"/><stop offset=".4" stopColor="#782d3a"/><stop offset=".7" stopColor="#542030"/><stop offset="1" stopColor="#260a14"/></linearGradient>
    </defs>
    <path d={shape} transform="translate(5 2)" fill="#280815" opacity=".1"/>
    <g clipPath={`url(#${id}-clip)`}>
      <path d={shape} fill={`url(#${id}-base)`}/>
      {upper.slice(0, -1).map((value, i) => <path key={`upper-${i}`} d={upperFold(value, upper[i + 1])} fill={`url(#${id}-pleat)`}/>)}
      {lower.slice(0, -1).map((value, i) => <path key={`lower-${i}`} d={lowerFold(value, lower[i + 1])} fill={`url(#${id}-tail)`}/>)}
      <path d={shape} fill={`url(#${id}-shade)`}/>
      <path d={`M${gatherX - 9} ${gatherY + 9}C${gatherX - 2} ${gatherY + 35} ${gatherX - 7} ${gatherY + 61} ${gatherX - 19} ${gatherY + 82}L${gatherX - 30} ${gatherY + 70}C${gatherX - 17} ${gatherY + 48} ${gatherX - 15} ${gatherY + 30} ${gatherX - 17} ${gatherY + 10}Z`} fill={`url(#${id}-tie)`}/>
    </g>
    <path d={`M0 ${gatherY - 12}C26 ${gatherY - 10} 51 ${gatherY - 12} ${gatherX} ${gatherY - 20}L${gatherX + 6} ${gatherY - 2}C53 ${gatherY + 12} 27 ${gatherY + 16} 0 ${gatherY + 13}Z`} fill={`url(#${id}-tie)`}/>
    <path d={`M${gatherX - 13} ${gatherY - 15}C${gatherX - 4} ${gatherY - 20} ${gatherX + 7} ${gatherY - 14} ${gatherX + 8} ${gatherY - 5}L${gatherX + 2} ${gatherY + 9}C${gatherX - 5} ${gatherY + 14} ${gatherX - 17} ${gatherY + 8} ${gatherX - 17} ${gatherY}Z`} fill={`url(#${id}-pleat)`}/>
  </svg>;
}
