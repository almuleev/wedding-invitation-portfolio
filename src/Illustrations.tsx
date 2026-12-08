export function Bow({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 160 85" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M80 40C51 3 12 4 15 27c3 25 42 17 65 13Zm0 0C109 3 148 4 145 27c-3 25-42 17-65 13Z"/><path d="M80 40C58 31 37 22 24 24m56 16c22-9 43-18 56-16M80 40c-5 16-23 27-36 35m36-35c5 16 23 27 36 35M76 37l8 6m-7 0 6-7"/></g></svg>;
}

export function Icon({ name, className = '' }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    gift: <><path d="M12 30h40v22H12zM9 22h46v8H9zM32 22v30"/><path d="M32 22c-4-12-17-15-17-7 0 7 11 7 17 7Zm0 0c4-12 17-15 17-7 0 7-11 7-17 7Z"/></>,
    heart: <path d="M32 51S7 36 12 22c4-10 15-9 20 0 5-9 16-10 20 0 5 14-20 29-20 29Z" />,
    rings: <><circle cx="24" cy="39" r="14"/><circle cx="40" cy="39" r="14"/><path d="m32 15 4-6h8l4 6-8 10Zm0 0h16M36 9l4 16 4-16M40 9v6"/></>,
    glasses: <>
      <g transform="rotate(16 24 13)"><path d="M16 13h16l-1 15a7 7 0 0 1-14 0ZM24 35v17M17 52h14M17 24h14"/></g>
      <g transform="rotate(-16 40 13)"><path d="M32 13h16l-1 15a7 7 0 0 1-14 0ZM40 35v17M33 52h14M33 24h14"/></g>
      <path d="M32 3v4M25 5l2 3M39 5l-2 3"/>
    </>,
    theatre: <>
      <g transform="rotate(10 46 26)"><path d="M35 10q11 5 22 0v14q0 12-11 18-11-6-11-18ZM39 21l5 2m4 0 5-2M40 32q6-7 12 0"/></g>
      <g transform="rotate(-10 18 39)"><path d="M7 23q11 5 22 0v14q0 12-11 18Q7 49 7 37ZM11 33q3-3 6 0m4 0q3-3 5 0M12 41q6 8 12 0"/></g>
    </>,
    moon: <><path d="M36 9a24 24 0 1 0 0 48C25 51 20 42 20 33S25 15 36 9Z"/><path d="m49 13 2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM53 39l1.2 2.8L57 43l-2.8 1.2L53 47l-1.2-2.8L49 43l2.8-1.2Z"/></>,
    pin: <><path d="M49 25c0 15-17 32-17 32S15 40 15 25a17 17 0 0 1 34 0Z"/><circle cx="32" cy="25" r="6"/></>,
    phone: <path d="M16 9 9 18c-2 14 23 39 37 37l9-7-12-13-7 5c-5-2-10-7-12-12l5-7Z"/>,
    check: <path d="m14 33 12 12 25-27"/>,
    sparkle: <path d="M32 4c0 20 8 28 28 28-20 0-28 8-28 28 0-20-8-28-28-28C24 32 32 24 32 4Z"/>,
    menu: <path d="M12 22h40M12 41h40"/>,
    close: <path d="m17 17 30 30m0-30L17 47"/>,
  };
  return <svg className={`line-icon ${className}`} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.heart}</svg>;
}

export function Outfit({ dress = false, color = '#591d28', variant = 0 }: { dress?: boolean; color?: string; variant?: number }) {
  return <svg viewBox="0 0 110 190" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round"><path d="M48 22c0-15 17-15 17 0 0 16-17 16-17 0Zm1-9c2-9 17-9 18 3m-12 20v7m7-7v7"/>{dress ? <><path d={`M45 44 31 52l-9 49 6 2 13-38 4 28-24 75c21 10 49 11 70 0L68 93l4-28 12 38 6-2-9-49-15-8-10 11Z`} fill={color}/><path d="m47 45 9 14 9-14M45 92h23m-23 4-8 64m20-63-1 68m12-67 10 66M44 174l-2 9h12l2-8m8 0 1 8h12l-5-9"/></> : <><path d="m45 44-15 9-10 57 8 2 12-42-2 49h39l-5-49 11 42 8-2-10-57-15-9-10 12Z" fill={color}/><path d="m45 44 11 12-10 15-7-21m27-6-10 12 10 15 8-21M56 57v61M38 119l3 55h12l4-45 5 45h12l3-55M41 174l-6 9h19v-9m8 0v9h19l-7-9M50 47l6 5 6-5"/></>}{variant === 1 && <path d="M46 81h18M42 139l5 3m20-21 4 4"/>}</g></svg>;
}
