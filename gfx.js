export const ICON={
teeth:'<svg viewBox="0 0 48 48"><rect x="20" y="4" width="8" height="40" rx="4" fill="#5cc2ff"/><rect x="18" y="4" width="12" height="13" rx="3" fill="#fff" stroke="#17324d" stroke-width="2"/><path d="M19 8h10M19 12h10" stroke="#9adfff" stroke-width="2"/><circle cx="36" cy="10" r="3" fill="#bfe9ff"/><circle cx="40" cy="17" r="2" fill="#bfe9ff"/></svg>',
bed:'<svg viewBox="0 0 48 48"><rect x="4" y="22" width="40" height="14" rx="4" fill="#ff8fa3"/><rect x="4" y="16" width="13" height="10" rx="4" fill="#fff" stroke="#17324d" stroke-width="2"/><rect x="4" y="36" width="4" height="7" fill="#17324d"/><rect x="40" y="36" width="4" height="7" fill="#17324d"/><path d="M20 22h24" stroke="#e5627c" stroke-width="3"/></svg>',
plate:'<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="15" fill="#fff" stroke="#17324d" stroke-width="2"/><circle cx="24" cy="26" r="9" fill="#ffe9a8"/><rect x="5" y="12" width="3" height="28" rx="1.5" fill="#8a9bb0"/><rect x="40" y="12" width="3" height="28" rx="1.5" fill="#8a9bb0"/></svg>',
toys:'<svg viewBox="0 0 48 48"><rect x="6" y="26" width="16" height="16" rx="3" fill="#ff6b3d"/><rect x="24" y="26" width="16" height="16" rx="3" fill="#4cc38a"/><rect x="15" y="9" width="16" height="16" rx="3" fill="#ffd23f"/><text x="23" y="22" font-size="11" font-weight="700" text-anchor="middle" fill="#17324d" font-family="Fredoka">A</text></svg>',
book:'<svg viewBox="0 0 48 48"><path d="M24 12C18 8 10 8 5 10v28c5-2 13-2 19 2z" fill="#7d6bff"/><path d="M24 12c6-4 14-4 19-2v28c-5-2-13-2-19 2z" fill="#a597ff"/><path d="M24 12v28" stroke="#17324d" stroke-width="2"/></svg>',
basket:'<svg viewBox="0 0 48 48"><path d="M10 14c3 4 7 5 9 3l-2 7h14l-2-7c2 2 6 1 9-3l-6-4h-14z" fill="#ff8fa3"/><path d="M6 24h36l-4 18H10z" fill="#e9a55a"/><path d="M9 30h30M11 36h26M16 24l2 18M24 24v18M32 24l-2 18" stroke="#c47a32" stroke-width="2"/></svg>'};

export const FOX='<svg viewBox="0 0 60 60" width="64" height="64" role="img" aria-label="Bambolina di Valentina"><defs><clipPath id="dc"><circle cx="30" cy="30" r="30"/></clipPath></defs><circle cx="30" cy="30" r="30" fill="#ffe1ef"/><g clip-path="url(#dc)"><path d="M21 52h18l5 10H16z" fill="#ff4f8b"/><path d="M24 52l6 5 6-5" fill="#fff"/><rect x="26" y="47" width="8" height="6" fill="#ffd9c2"/><path d="M6 22c-4 10-2 24 6 30M54 22c4 10 2 24-6 30" stroke="#b05cff" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="30" cy="7" r="8" fill="#b05cff"/><ellipse cx="30" cy="30" rx="20" ry="19" fill="#ffd9c2"/><path d="M10 28c0-14 9-20 20-20s20 6 20 20c-2-7-7-10-12-9-3-4-9-5-14-2-6-1-12 3-14 11z" fill="#b05cff"/><path d="M22 12c3 2 7 2 9 0" stroke="#d9a3ff" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="21.5" cy="32" rx="6.5" ry="7.5" fill="#fff"/><ellipse cx="38.5" cy="32" rx="6.5" ry="7.5" fill="#fff"/><circle cx="22" cy="33" r="5.2" fill="#3fb6ff"/><circle cx="38" cy="33" r="5.2" fill="#3fb6ff"/><circle cx="22" cy="33.5" r="3" fill="#17324d"/><circle cx="38" cy="33.5" r="3" fill="#17324d"/><circle cx="23.6" cy="31.2" r="1.6" fill="#fff"/><circle cx="39.6" cy="31.2" r="1.6" fill="#fff"/><path d="M14.5 27.5l-2.5-2M16.5 25.6l-1.4-2.6M45.5 27.5l2.5-2M43.5 25.6l1.4-2.6M15 30c3-5 10-5 13 0M32 30c3-5 10-5 13 0" stroke="#17324d" stroke-width="1.6" stroke-linecap="round" fill="none"/><circle cx="15" cy="41" r="3.2" fill="#ff8fa3" opacity=".7"/><circle cx="45" cy="41" r="3.2" fill="#ff8fa3" opacity=".7"/><path d="M26 42.5q4-2.5 8 0q-4 4-8 0z" fill="#ff2e7e"/><path d="M28.5 42.2l1.2.6" stroke="#fff" stroke-width="1" stroke-linecap="round"/><path d="M44 14l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill="#fff"/></g></svg>';

export const STAR='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z" fill="#ffc400" stroke="#d98a00" stroke-width="1.2"/></svg>';

export function jar(pts,pend,goal){
 const top=48,bot=222,H=bot-top,lvl=Math.min(1,pts/goal),pl=Math.min(1,(pts+pend)/goal);
 const fy=bot-H*lvl,py=bot-H*pl;let seed=7,rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 let stars='';const n=Math.round(pts/2);for(let i=0;i<n;i++){const x=48+rnd()*104,y=bot-6-rnd()*(H*lvl-10);stars+=`<use href="#st" x="${x-9}" y="${y-9}" transform="rotate(${rnd()*60-30} ${x} ${y})"/>`}
 return `<svg viewBox="0 0 200 240" role="img" aria-label="Barattolo con ${pts} stelline su ${goal}">
 <defs><clipPath id="jc"><rect x="30" y="44" width="140" height="182" rx="30"/></clipPath>
 <symbol id="st" viewBox="0 0 24 24" width="18" height="18"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z" fill="#ffc400" stroke="#c77d00" stroke-width="1.4"/></symbol>
 <linearGradient id="hn" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#ffc400"/></linearGradient></defs>
 <ellipse cx="100" cy="232" rx="78" ry="7" fill="#17324d" opacity=".12"/>
 <rect x="30" y="44" width="140" height="182" rx="30" fill="#ffffff" opacity=".55"/>
 <g clip-path="url(#jc)">
  ${pend?`<rect x="30" y="${py}" width="140" height="${fy-py}" fill="#ffe680" opacity=".45"/><line x1="30" x2="170" y1="${py}" y2="${py}" stroke="#d98a00" stroke-width="2" stroke-dasharray="6 5"/>`:''}
  <rect x="30" y="${fy}" width="140" height="${bot-fy+10}" fill="url(#hn)"/>${stars}
  <rect x="40" y="56" width="12" height="150" rx="6" fill="#fff" opacity=".6"/>
 </g>
 <line x1="22" x2="178" y1="${top}" y2="${top}" stroke="#17324d" stroke-width="2" stroke-dasharray="3 5" opacity=".35"/>
 <rect x="30" y="44" width="140" height="182" rx="30" fill="none" stroke="#17324d" stroke-width="3" opacity=".8"/>
 <rect x="48" y="26" width="104" height="22" rx="6" fill="#e5484d"/><rect x="48" y="26" width="104" height="7" rx="3" fill="#ff7a7e"/>
 </svg>`}

export const CONE='<svg viewBox="0 0 80 100" width="96" height="120" aria-hidden="true"><path d="M24 50l16 46 16-46z" fill="#e9a55a"/><path d="M28 56l20 10M32 66l14 7M26 60l26-6M30 72l20-6" stroke="#c47a32" stroke-width="2"/><circle cx="40" cy="34" r="18" fill="#ff8fa3"/><circle cx="27" cy="46" r="12" fill="#fff1c9"/><circle cx="53" cy="46" r="12" fill="#a8e6cf"/><circle cx="40" cy="14" r="5" fill="#e5484d"/></svg>';

