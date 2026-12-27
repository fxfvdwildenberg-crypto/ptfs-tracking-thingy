import React from 'react';
const fmt=(n,len=3)=>n==null?'---':String(Math.round(n)).padStart(len,'0');
function Tape({x,y,w,h,value,step,unit,side='left',digits=3}) {
 const center=y+h/2,spacing=42,base=value==null?0:Math.round(value/step)*step;
 return <g><rect x={x} y={y} width={w} height={h} fill="#050607" stroke="#d7d9d6" strokeWidth="1.5"/>
 {Array.from({length:9},(_,i)=>i-4).map(n=>{const yy=center-n*spacing,v=base+n*step;return <g key={n}><line x1={side==='left'?x+w-15:x} x2={side==='left'?x+w:x+15} y1={yy} y2={yy} stroke="#f1f1ed" strokeWidth="2"/><text x={side==='left'?x+w-20:x+20} y={yy+6} textAnchor={side==='left'?'end':'start'} className="pfd-scale">{Math.max(0,v).toString().padStart(digits,'0')}</text></g>})}
 <path d={side==='left'?'M'+(x+w-2)+' '+(center-22)+' h17 l13 22 -13 22 h-17 z':'M'+(x+2)+' '+(center-22)+' h-17 l-13 22 13 22 h17 z'} fill="#080a0b" stroke="#f4f4ef" strokeWidth="1.5"/>
 <text x={side==='left'?x+w-20:x+20} y={center+8} textAnchor={side==='left'?'end':'start'} className="pfd-current">{fmt(value,digits)}</text><text x={x+w/2} y={y-10} textAnchor="middle" className="pfd-label">{unit}</text></g>;
}
function AltitudeTape({x,y,w,h,value}) {
 const center=y+h/2,spacing=42,base=value==null?0:Math.floor(value/100)*100;
 const fraction=value==null?0:(value-base)/100;
 return <g>
  <rect x={x} y={y} width={w} height={h} fill="#050607" stroke="#d7d9d6" strokeWidth="1.5"/>
  {Array.from({length:9},(_,i)=>i-4).map(n=>{
   const yy=center-n*spacing+fraction*spacing,v=base+n*100;
   return <g key={n}>
    <line x1={x} x2={x+17} y1={yy} y2={yy} stroke="#f1f1ed" strokeWidth="2"/>
    <text x={x+23} y={yy+6} textAnchor="start" className="pfd-scale">{String(v).padStart(5,'0')}</text>
   </g>;
  })}
  <rect x={x-3} y={center-23} width={w+6} height="46" fill="#747c7e" stroke="#d8dfdc" strokeWidth="2"/>
  <text x={x+w/2-5} y={center+8} textAnchor="middle" className="pfd-alt-current">{fmt(value,5)}</text>
  <text x={x+w-5} y={y-10} textAnchor="end" className="pfd-label">ALT</text>
  <text x={x+w-7} y={center+4} textAnchor="end" className="pfd-alt-unit">FT</text>
 </g>;
}
function Attitude(){const ys=[-40,-30,-20,-10,0,10,20,30,40];return <g><defs><clipPath id="attClip"><rect x="260" y="130" width="480" height="355"/></clipPath></defs><g clipPath="url(#attClip)"><rect x="260" y="130" width="480" height="355" fill="#0877b2"/><path d="M260 307 L740 307 L740 500 L260 500Z" fill="#8b6840"/><line x1="260" y1="307" x2="740" y2="307" stroke="#fff" strokeWidth="2.5"/>
 {ys.filter(n=>n!==0).map(n=>{const yy=307-n*5.2,half=n%20===0?48:25;return <g key={n} stroke="#fff" fill="none" strokeWidth="2"><line x1={500-half} y1={yy} x2={500+half} y2={yy}/><text x={500-half-12} y={yy+4} fill="#fff" stroke="none" fontSize="11" textAnchor="end">{Math.abs(n)}</text><text x={500+half+12} y={yy+4} fill="#fff" stroke="none" fontSize="11">{Math.abs(n)}</text></g>})}</g><rect x="260" y="130" width="480" height="355" fill="none" stroke="#f0f0eb" strokeWidth="2"/><g stroke="#f4d447" strokeWidth="5" fill="none" strokeLinecap="square"><path d="M500 293 v27 M500 307 h-86 q-24 0 -24 18 v7 M500 307 h86 q24 0 24 18 v7 M500 293 v-17"/></g><text x="500" y="468" textAnchor="middle" className="pfd-small">ATTITUDE NOT AVAILABLE FROM PTFS HUD</text></g>}
export default function PFD({data={},live=false}){const heading=data.heading==null?null:Math.round(data.heading)%360;return <div className="airbus-pfd"><svg viewBox="0 0 1000 650" role="img" aria-label="Airbus A320 style primary flight display"><rect width="1000" height="650" fill="#000"/>
 <g className="pfd-fma"><rect x="270" y="24" width="460" height="78" fill="none" stroke="#ddd" strokeWidth="1.5"/>{[0,1,2,3].map(i=><line key={i} x1={385+i*115} y1="24" x2={385+i*115} y2="102" stroke="#777"/>)}<text x="327" y="48" textAnchor="middle">THRUST</text><text x="442" y="48" textAnchor="middle">SPEED</text><text x="557" y="48" textAnchor="middle">LATERAL</text><text x="672" y="48" textAnchor="middle">VERTICAL</text><text x="327" y="78" textAnchor="middle" className="pfd-green">MAN</text><text x="442" y="78" textAnchor="middle" className="pfd-green">---</text><text x="557" y="78" textAnchor="middle" className="pfd-green">HDG</text><text x="672" y="78" textAnchor="middle" className="pfd-green">---</text></g>
 <Tape x={95} y={155} w={125} h={335} value={data.speed} step={10} unit=" knots" side="left" digits={3}/><AltitudeTape x={780} y={155} w={125} h={335} value={data.altitude}/><Attitude/>
 <g transform="translate(270 525)"><rect width="460" height="68" fill="none" stroke="#eee" strokeWidth="1.5"/>{Array.from({length:9},(_,i)=>{const v=((Math.round((heading??0)/10)*10-40+i*10)%360+360)%360;return <g key={i}><line x1={i*57.5+28.75} y1="0" x2={i*57.5+28.75} y2={i%2===0?15:9} stroke="#fff" strokeWidth="2"/><text x={i*57.5+28.75} y="39" textAnchor="middle" className="pfd-heading">{heading==null?'---':String(v).padStart(3,'0')}</text></g>})}<path d="M230 0 l-9 -12 h18 z" fill="#f3d54b"/><rect x="195" y="42" width="70" height="25" fill="#050505" stroke="#f3d54b" strokeWidth="2"/><text x="230" y="61" textAnchor="middle" className="pfd-current">{fmt(heading,3)}</text></g>
 <text x="95" y="610" className="pfd-label">VLS ---</text><text x="780" y="610" className="pfd-label">QNH ----</text><text x="500" y="630" textAnchor="middle" className="pfd-small">{live?'LIVE PTFS DATA':'STANDBY'} • EXPERIMENTAL SIMULATOR DISPLAY</text></svg></div>}
