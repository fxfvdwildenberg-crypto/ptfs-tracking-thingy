import React, { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Radio, Signal, SignalZero } from 'lucide-react';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function pad(value, digits) {
  return value == null ? '---' : String(Math.round(value)).padStart(digits, '0');
}

function SpeedTape({ value }) {
  const base = value == null ? 0 : Math.floor(value / 10) * 10;
  return <div className="scale speed-scale">
    <div className="scale-title">SPEED</div>
    <div className="scale-window">
      <div className="scale-ticks">{[-4,-3,-2,-1,0,1,2,3,4].map(n => <div className={'scale-tick '+(n===0?'current':'')} key={n}><span>{value == null ? '—' : Math.max(0,base+n*10)}</span><i/></div>)}</div>
      <div className="value-box speed-value">{pad(value,3)}<small>KT</small></div>
    </div>
  </div>;
}

function AltitudeTape({ value }) {
  const base = value == null ? 0 : Math.floor(value / 100) * 100;
  return <div className="scale altitude-scale">
    <div className="scale-title">ALT</div>
    <div className="scale-window">
      <div className="scale-ticks">{[-4,-3,-2,-1,0,1,2,3,4].map(n => <div className={'scale-tick '+(n===0?'current':'')} key={n}><span>{value == null ? '—' : Math.abs(base+n*100)>=1000 ? String(Math.round((base+n*100)/100)*100).padStart(5,'0') : String(Math.max(0,base+n*100)).padStart(4,'0')}</span><i/></div>)}</div>
      <div className="value-box altitude-value">{pad(value,5)}</div>
    </div>
    <div className="baro">QNH <b>----</b></div>
  </div>;
}

function Attitude({ heading }) {
  return <div className="attitude-window">
    <div className="attitude-clip">
      <div className="attitude-sky"/>
      <div className="attitude-earth"/>
      <div className="attitude-horizon"/>
      <div className="pitch-ladder">
        {[-30,-20,-10,10,20,30].map(v=><div className="pitch-line" key={v} style={{top:`calc(50% + ${v*1.35}px)`}}><span>{Math.abs(v)}</span><i/><span>{Math.abs(v)}</span></div>)}
      </div>
    </div>
    <svg className="aircraft-symbol" viewBox="0 0 300 90" aria-label="Aircraft reference symbol">
      <path d="M150 14 L156 40 L270 54 L270 65 L158 58 L160 76 L183 82 L183 87 L150 82 L117 87 L117 82 L140 76 L142 58 L30 65 L30 54 L144 40 Z" fill="none" stroke="#f4d94c" strokeWidth="5" strokeLinejoin="round"/>
    </svg>
    <div className="attitude-warning">ATTITUDE DATA UNAVAILABLE</div>
    <div className="heading-strip">
      {[-3,-2,-1,0,1,2,3].map(n=><span key={n}>{heading==null?'—':String(((Math.round(heading/10)*10+n*10)%360+360)%360).padStart(3,'0')}</span>)}
      <i/>
    </div>
  </div>;
}

function PFD({ data, connected }) {
  return <section className="pfd">
    <div className="fma">
      <div><small>A/THR</small><b>---</b></div>
      <div><small>FMA</small><b>---</b></div>
      <div><small>AP / FD</small><b>---</b></div>
      <div className="fma-status"><small>DATA LINK</small><b>{connected?'LIVE':'STBY'}</b></div>
    </div>
    <SpeedTape value={data.speed}/>
    <Attitude heading={data.heading}/>
    <AltitudeTape value={data.altitude}/>
    <div className="pfd-bottom"><span>FD</span><span>LS</span><span>HDG {data.heading==null?'---':pad(data.heading,3)}°</span><span>PTFS / ATC365</span></div>
  </section>;
}

export default function App() {
  const [code,setCode]=useState('');
  const [connected,setConnected]=useState(false);
  const [status,setStatus]=useState('Voer de code van je laptop in.');
  const [data,setData]=useState({speed:null,altitude:null,heading:null,updatedAt:null});
  const channel=useRef(null);
  async function connect(e) {
    e?.preventDefault();
    const clean=code.replace(/\\D/g,'').slice(0,8);
    if(clean.length!==8){setStatus('De verbindingscode moet 8 cijfers hebben.');return;}
    if(!supabase){setStatus('Website niet geconfigureerd: Supabase-omgevingsvariabelen ontbreken.');return;}
    if(channel.current) await supabase.removeChannel(channel.current);
    setConnected(false); setStatus('Verbinden…');
    const ch=supabase.channel('pfd-'+clean,{config:{broadcast:{self:false}}});
    ch.on('broadcast',{event:'telemetry'},({payload})=>{
      setData({...payload,updatedAt:Date.now()}); setConnected(true); setStatus('Live gegevens ontvangen.');
    }).subscribe(s=>{
      if(s==='SUBSCRIBED') setStatus('Verbonden. Wachten op gegevens van de laptop…');
      if(s==='CHANNEL_ERROR'||s==='TIMED_OUT') setStatus('Verbinding mislukt. Controleer de code en probeer opnieuw.');
    });
    channel.current=ch;
  }
  useEffect(()=>()=>{if(channel.current&&supabase) supabase.removeChannel(channel.current);},[]);
  const age=data.updatedAt?Math.max(0,Math.round((Date.now()-data.updatedAt)/1000)):null;
  return <main className="shell">
    <header><div className="brand"><b>ATC365</b><span>PTFS FLIGHT DATA</span></div><div className={'connection '+(connected?'online':'')}><i/>{connected?'LIVE':'STANDBY'}</div></header>
    {!connected&&<form className="connect-card" onSubmit={connect}><Radio size={20}/><div><h1>Connect PFD</h1><p>Start de tracking-app op je laptop en voer de 8-cijferige code in.</p></div><label htmlFor="code">PAIRING CODE</label><input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="12345678" value={code} onChange={e=>setCode(e.target.value.replace(/\\D/g,'').slice(0,8))}/><button type="submit">CONNECT</button><div className="status">{status}</div></form>}
    <PFD data={data} connected={connected}/>
    <div className="bottom-status"><span>{connected?<Signal size={14}/>:<SignalZero size={14}/>} {status}</span>{age!==null&&<span>UPDATE {age}s</span>}</div>
    <footer>ATC365 • EXPERIMENTAL SIMULATOR DISPLAY • NOT FOR REAL FLIGHT</footer>
  </main>;
}
