import React, { useEffect, useRef } from 'react';
const fmt=(n,len=3)=>n==null?'---':String(Math.round(n)).padStart(len,'0');
function Tape({x,y,w,h,value,step,unit,side='left',digits=3}) {
 const center=y+h/2,spacing=42,base=value==null?0:Math.round(value/step)*step;
 return <g><rect x={x} y={y} width={w} height={h} fill="#050607" stroke="#d7d9d6" strokeWidth="1.5"/>
 {Array.from({length:9},(_,i)=>i-4).map(n=>{const yy=center-n*spacing,v=base+n*step;return <g key={n}><line x1={side==='left'?x+w-15:x} x2={side==='left'?x+w:x+15} y1={yy} y2={yy} stroke="#f1f1ed" strokeWidth="2"/><text x={side==='left'?x+w-20:x+20} y={yy+6} textAnchor={side==='left'?'end':'start'} className="pfd-scale">{Math.max(0,v).toString().padStart(digits,'0')}</text></g>})}
 <path d={side==='left'?'M'+(x+w-2)+' '+(center-22)+' h17 l13 22 -13 22 h-17 z':'M'+(x+2)+' '+(center-22)+' h-17 l-13 22 13 22 h17 z'} fill="#080a0b" stroke="#f4f4ef" strokeWidth="1.5"/>
 <text x={side==='left'?x+w-20:x+20} y={center+8} textAnchor={side==='left'?'end':'start'} className="pfd-current">{fmt(value,digits)}</text><text x={x+w/2} y={y-10} textAnchor="middle" className="pfd-label">{unit}</text></g>;
}

/*
 * Altitude tape drawing logic adapted from the altTape() and PFD screen code
 * in onatcakici/a320homecockpit (MIT License).
 * Copyright (c) 2026 Onat Cakici.
 * Original: https://github.com/onatcakici/a320homecockpit
 * The original canvas drawing routine is retained; simulator state is mapped
 * to this app's telemetry fields.
 */
const ALT_C = { g:'#2ee23f', c:'#1fd5dc', a:'#ffa21c', w:'#f3f2ed', m:'#ff5cf2', y:'#f3f32e', r:'#ff3b30', dk:'#2a2e33' };
function altTxt(ctx,s,x,y,col,size,align,font) {
 ctx.fillStyle=col; ctx.font=(size||44)+'px '+(font||'Arial, sans-serif');
 ctx.textAlign=align||'left'; ctx.textBaseline='alphabetic'; ctx.fillText(s,x,y);
}
function altLine(ctx,pts,col,w) {
 ctx.strokeStyle=col; ctx.lineWidth=w||4; ctx.beginPath();
 pts.forEach((p,i)=>(i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]))); ctx.stroke();
}
function altBox(ctx,x,y,w,h,col,lw) { ctx.strokeStyle=col; ctx.lineWidth=lw||4; ctx.strokeRect(x,y,w,h); }
function drawOriginalAltTape(ctx,data) {
 const ac={alt:data.altitude,vs:data.verticalSpeed||0,airborne:!!data.airborne};
 const ef={std:!!data.std,qnh:Number.isFinite(data.qnh)?data.qnh:1013.25,unit:data.qnhUnit||'hPa'};
 const selected=Number.isFinite(data.selectedAltitude)?data.selectedAltitude:null;
 const fm={perf:{appr:{baro:Number.isFinite(data.minimumAltitude)?data.minimumAltitude:null,transLvl:data.transitionLevel||130}}};
 const fl={fg:{vert:data.verticalMode||''}};
 const adr=Number.isFinite(ac.alt);
 const qnhDay=Number.isFinite(data.qnhDay)?data.qnhDay:1013.25;
 const x0=735,w=125,cy=470,top=250,bot=690,ppf=0.38;
 ctx.fillStyle=ALT_C.dk; ctx.fillRect(x0,top,w,bot-top);
 if(!adr){altTxt(ctx,'ALT',x0+w/2,cy+16,ALT_C.r,48,'center');return;}
 const qnh=ef.std?1013.25:ef.qnh;
 const ind=ac.alt+(qnh-qnhDay)*27.3;
 ctx.save(); ctx.beginPath(); ctx.rect(x0,top,w+30,bot-top); ctx.clip();
 const yOf=a=>cy-(a-ind)*ppf;
 for(let a=Math.floor((ind-700)/100)*100;a<=ind+700;a+=100){
  const y=yOf(a); altLine(ctx,[[x0,y],[x0+16,y]],ALT_C.w,4);
  if(a%500===0)altTxt(ctx,String(Math.round(a/100)).padStart(3,'0'),x0+24,y+14,ALT_C.w,40);
 }
 if(Number.isFinite(data.groundElevation)){
  const yg=yOf(data.groundElevation+(qnh-qnhDay)*27.3);
  if(yg<bot+40){ctx.fillStyle=ALT_C.r;ctx.fillRect(x0+w-12,yg,12,bot+40-yg);}
 }
 if(selected!==null){
  const yf=yOf(selected);
  if(yf>=top&&yf<=bot)altBox(ctx,x0+2,yf-20,30,40,ALT_C.c,4);
 }
 ctx.restore();
 altLine(ctx,[[x0,top],[x0+w,top]],ALT_C.w,3); altLine(ctx,[[x0,bot],[x0+w,bot]],ALT_C.w,3);
 const xl=x0-10,xd=x0+84,xr=x0+w+10;
 const win=[[xl,cy-34],[xd,cy-34],[xd,cy-54],[xr,cy-54],[xr,cy+54],[xd,cy+54],[xd,cy+34],[xl,cy+34]];
 ctx.fillStyle='#000';ctx.beginPath();win.forEach((p,i)=>(i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])));ctx.closePath();ctx.fill();
 const a=Math.max(0,ind),hundreds=Math.floor(a/100),tens=a-hundreds*100;
 const mda=fm.perf.appr.baro;
 const digits=mda&&ac.airborne&&ind<mda?ALT_C.a:ALT_C.g;
 altTxt(ctx,String(hundreds),xd-4,cy+17,digits,46,'right','monospace');
 ctx.save();ctx.beginPath();ctx.rect(xd,cy-52,xr-xd,104);ctx.clip();
 const step=36;
 for(let v=Math.floor(tens/20)*20-40;v<=tens+60;v+=20){
  const y=cy+13-(v-tens)/20*step;
  altTxt(ctx,String(((v%100)+100)%100).padStart(2,'0'),xd+6,y,digits,36,'left','monospace');
 }
 ctx.restore();
 const dAlt=selected===null?Infinity:Math.abs(ind-selected);
 const toward=selected!==null&&(selected-ind)*(ac.vs||0)>0;
 const alert=ac.airborne&&dAlt>=250&&dAlt<=750&&toward&&!['G/S','G/S*','LAND','FLARE'].includes(fl.fg.vert);
 const flashing=Math.floor(performance.now()/450)%2===0;
 altLine(ctx,win.concat([win[0]]),ALT_C.y,alert&&flashing?8:4);
 if(selected!==null){
  const showFl=ef.std,ft=showFl?'FL'+String(Math.round(selected/100)).padStart(3,'0'):String(selected);
  if(yOf(selected)<top)altTxt(ctx,ft,x0+w/2,top-12,ALT_C.c,40,'center');
  if(yOf(selected)>bot)altTxt(ctx,ft,x0+w/2,bot+44,ALT_C.c,40,'center');
 }
 const ta=12000,tl=(fm.perf.appr.transLvl||130)*100;
 const wrong=ac.airborne&&((!ef.std&&ac.vs>200&&ac.alt>ta+100)||(ef.std&&ac.vs< -200&&ac.alt<tl-100));
 if(!wrong||flashing){
  if(ef.std){altBox(ctx,x0+20,770,96,50,ALT_C.y,4);altTxt(ctx,'STD',x0+68,810,ALT_C.c,42,'center');}
  else{altTxt(ctx,'QNH',x0+4,810,ALT_C.c,36);altTxt(ctx,ef.unit==='hPa'?String(Math.round(ef.qnh)):(ef.qnh*0.02953).toFixed(2),x0+82,810,ALT_C.c,42);}
 }
}
function OriginalAltitudeTape({data}) {
 const canvasRef=useRef(null);
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const draw=()=>{ctx.clearRect(0,0,1000,1000);ctx.save();ctx.scale(1,0.65);drawOriginalAltTape(ctx,data);ctx.restore();};
  draw();const timer=setInterval(draw,450);return()=>clearInterval(timer);
 },[data]);
 return <foreignObject x="0" y="0" width="1000" height="650">
  <canvas ref={canvasRef} width="1000" height="1000" style={{width:'1000px',height:'650px',display:'block',pointerEvents:'none'}} />
 </foreignObject>;
}

function Attitude(){const ys=[-40,-30,-20,-10,0,10,20,30,40];return <g><defs><clipPath id="attClip"><rect x="260" y="130" width="480" height="355"/></clipPath></defs><g clipPath="url(#attClip)"><rect x="260" y="130" width="480" height="355" fill="#0877b2"/><path d="M260 307 L740 307 L740 500 L260 500Z" fill="#8b6840"/><line x1="260" y1="307" x2="740" y2="307" stroke="#fff" strokeWidth="2.5"/>
 {ys.filter(n=>n!==0).map(n=>{const yy=307-n*5.2,half=n%20===0?48:25;return <g key={n} stroke="#fff" fill="none" strokeWidth="2"><line x1={500-half} y1={yy} x2={500+half} y2={yy}/><text x={500-half-12} y={yy+4} fill="#fff" stroke="none" fontSize="11" textAnchor="end">{Math.abs(n)}</text><text x={500+half+12} y={yy+4} fill="#fff" stroke="none" fontSize="11">{Math.abs(n)}</text></g>})}</g><rect x="260" y="130" width="480" height="355" fill="none" stroke="#f0f0eb" strokeWidth="2"/><g stroke="#f4d447" strokeWidth="5" fill="none" strokeLinecap="square"><path d="M500 293 v27 M500 307 h-86 q-24 0 -24 18 v7 M500 307 h86 q24 0 24 18 v7 M500 293 v-17"/></g><text x="500" y="468" textAnchor="middle" className="pfd-small">ATTITUDE NOT AVAILABLE FROM PTFS HUD</text></g>}
export default function PFD({data={},live=false}){const heading=data.heading==null?null:Math.round(data.heading)%360;return <div className="airbus-pfd"><svg viewBox="0 0 1000 650" role="img" aria-label="Airbus A320 style primary flight display"><rect width="1000" height="650" fill="#000"/>
 <g className="pfd-fma"><rect x="270" y="24" width="460" height="78" fill="none" stroke="#ddd" strokeWidth="1.5"/>{[0,1,2,3].map(i=><line key={i} x1={385+i*115} y1="24" x2={385+i*115} y2="102" stroke="#777"/>)}<text x="327" y="48" textAnchor="middle">THRUST</text><text x="442" y="48" textAnchor="middle">SPEED</text><text x="557" y="48" textAnchor="middle">LATERAL</text><text x="672" y="48" textAnchor="middle">VERTICAL</text><text x="327" y="78" textAnchor="middle" className="pfd-green">MAN</text><text x="442" y="78" textAnchor="middle" className="pfd-green">---</text><text x="557" y="78" textAnchor="middle" className="pfd-green">HDG</text><text x="672" y="78" textAnchor="middle" className="pfd-green">---</text></g>
 <Tape x={95} y={155} w={125} h={335} value={data.speed} step={10} unit=" knots" side="left" digits={3}/><Attitude/>
 <g transform="translate(270 525)"><rect width="460" height="68" fill="none" stroke="#eee" strokeWidth="1.5"/>{Array.from({length:9},(_,i)=>{const v=((Math.round((heading??0)/10)*10-40+i*10)%360+360)%360;return <g key={i}><line x1={i*57.5+28.75} y1="0" x2={i*57.5+28.75} y2={i%2===0?15:9} stroke="#fff" strokeWidth="2"/><text x={i*57.5+28.75} y="39" textAnchor="middle" className="pfd-heading">{heading==null?'---':String(v).padStart(3,'0')}</text></g>})}<path d="M230 0 l-9 -12 h18 z" fill="#f3d54b"/><rect x="195" y="42" width="70" height="25" fill="#050505" stroke="#f3d54b" strokeWidth="2"/><text x="230" y="61" textAnchor="middle" className="pfd-current">{fmt(heading,3)}</text></g>
 <text x="95" y="610" className="pfd-label">VLS ---</text><text x="500" y="630" textAnchor="middle" className="pfd-small">{live?'LIVE PTFS DATA':'STANDBY'} • EXPERIMENTAL SIMULATOR DISPLAY</text><OriginalAltitudeTape data={data}/></svg></div>}
