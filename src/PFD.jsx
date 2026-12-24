import React from 'react';
const fmt=(n,len=3)=>n==null?'---':String(Math.round(n)).padStart(len,'0');
function Tape({x,y,w,h,value,step,unit,side='left',digits=3}) {
 const center=y+h/2,spacing=42,base=value==null?0:Math.round(value/step)*step;
 return <g><rect x={x} y={y} width={w} height={h} fill="#050607" stroke="#d7d9d6" strokeWidth="1.5"/>
 {Array.from({length:9},(_,i)=>i-4).map(n=>{const yy=center-n*spacing,v=base+n*step;return <g key={n}><line x1={side==='left'?x+w-15:x} x2={side==='left'?x+w:x+15} y1={yy} y2={yy} stroke="#f1f1ed" strokeWidth="2"/><text x={side==='left'?x+w-20:x+20} y={yy+6} textAnchor={side==='left'?'end':'start'} className="pfd-scale">{Math.max(0,v).toString().padStart(digits,'0')}</text></g>})}
 <path d={side==='left'?'M'+(x+w-2)+' '+(center-22)+' h17 l13 22 -13 22 h-17 z':'M'+(x+2)+' '+(center-22)+' h-17 l-13 22 13 22 h17 z'} fill="#080a0b" stroke="#f4f4ef" strokeWidth="1.5"/>
 <text x={side==='left'?x+w-20:x+20} y={center+8} textAnchor={side==='left'?'end':'start'} className="pfd-current">{fmt(value,digits)}</text><text x={x+w/2} y={y-10} textAnchor="middle" className="pfd-label">{unit}</text></g>;
}
function Attitude(){const marks=[-40,-30,-20,-10,10,20,30,40];return <g>
 <defs><clipPath id="attClip"><circle cx="500" cy="307" r="177"/></clipPath></defs>
 <g clipPath="url(#attClip)">
  <rect x="310" y="117" width="380" height="380" fill="#087eb5"/>
  <rect x="310" y="307" width="380" height="190" fill="#8a6038"/>
  <line x1="310" y1="307" x2="690" y2="307" stroke="#fff" strokeWidth="2.4"/>
  {marks.map(n=>{const yy=307-n*4.25,half=n%20===0?57:29;return <g key={n} stroke="#fff" fill="none" strokeWidth="2">
   <line x1={500-half} y1={yy} x2={500+half} y2={yy}/>
   <path d={'M'+(500-half)+' '+yy+' l8 -5 M'+(500+half)+' '+yy+' l-8 -5'}/>
   <text x={500-half-12} y={yy+4} fill="#fff" stroke="none" fontSize="12" textAnchor="end">{Math.abs(n)}</text>
   <text x={500+half+12} y={yy+4} fill="#fff" stroke="none" fontSize="12">{Math.abs(n)}</text>
  </g>})}
 </g>
 <circle cx="500" cy="307" r="177" fill="none" stroke="#d8d8d4" strokeWidth="2"/>
 <!-- interrupted side arcs and side cut-outs, matching the compact Airbus attitude aperture -->
 <path d="M323 270 L340 270 L340 344 L323 344 M677 270 L660 270 L660 344 L677 344" fill="#000" stroke="#000" strokeWidth="7"/>
 <g fill="none" stroke="#f1f1ed" strokeWidth="2">
  <path d="M370 165 Q500 102 630 165"/>
  <path d="M500 130 l-9 13 h18 z" fill="#f1f1ed"/>
  <path d="M370 449 Q500 512 630 449"/>
 </g>
 <g stroke="#f4d447" strokeWidth="5" fill="none" strokeLinecap="square">
  <path d="M500 292 v30 M500 307 h-82 q-24 0 -24 18 v7 M500 307 h82 q24 0 24 18 v7"/>
 </g>
 <text x="500" y="466" textAnchor="middle" className="pfd-small">ATTITUDE DATA UNAVAILABLE</text>
 </g>}
export default function PFD({data={},live=false}){const heading=data.heading==null?null:Math.round(data.heading)%360;return <div className="airbus-pfd"><svg viewBox="0 0 1000 650" role="img" aria-label="Airbus A320 style primary flight display"><rect width="1000" height="650" fill="#000"/>
 <g className="pfd-fma"><rect x="270" y="24" width="460" height="78" fill="none" stroke="#ddd" strokeWidth="1.5"/>{[0,1,2,3].map(i=><line key={i} x1={385+i*115} y1="24" x2={385+i*115} y2="102" stroke="#777"/>)}<text x="327" y="48" textAnchor="middle">THRUST</text><text x="442" y="48" textAnchor="middle">SPEED</text><text x="557" y="48" textAnchor="middle">LATERAL</text><text x="672" y="48" textAnchor="middle">VERTICAL</text><text x="327" y="78" textAnchor="middle" className="pfd-green">MAN</text><text x="442" y="78" textAnchor="middle" className="pfd-green">---</text><text x="557" y="78" textAnchor="middle" className="pfd-green">HDG</text><text x="672" y="78" textAnchor="middle" className="pfd-green">---</text></g>
 <Tape x={95} y={155} w={125} h={335} value={data.speed} step={10} unit=" knots" side="left" digits={3}/><Tape x={780} y={155} w={125} h={335} value={data.altitude} step={100} unit=" feet" side="right" digits={5}/><Attitude/>
 <g transform="translate(270 525)"><rect width="460" height="68" fill="none" stroke="#eee" strokeWidth="1.5"/>{Array.from({length:9},(_,i)=>{const v=((Math.round((heading??0)/10)*10-40+i*10)%360+360)%360;return <g key={i}><line x1={i*57.5+28.75} y1="0" x2={i*57.5+28.75} y2={i%2===0?15:9} stroke="#fff" strokeWidth="2"/><text x={i*57.5+28.75} y="39" textAnchor="middle" className="pfd-heading">{heading==null?'---':String(v).padStart(3,'0')}</text></g>})}<path d="M230 0 l-9 -12 h18 z" fill="#f3d54b"/><rect x="195" y="42" width="70" height="25" fill="#050505" stroke="#f3d54b" strokeWidth="2"/><text x="230" y="61" textAnchor="middle" className="pfd-current">{fmt(heading,3)}</text></g>
 <text x="95" y="610" className="pfd-label">VLS ---</text><text x="780" y="610" className="pfd-label">QNH ----</text><text x="500" y="630" textAnchor="middle" className="pfd-small">{live?'LIVE PTFS DATA':'STANDBY'} • EXPERIMENTAL SIMULATOR DISPLAY</text></svg></div>}
