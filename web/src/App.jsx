import React, { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Activity, Radio, Signal, SignalZero } from 'lucide-react';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function Metric({ label, value, unit, sub }) {
  return <section className="metric"><div className="metric-label">{label}</div><div className="metric-value">{value ?? '---'}<small>{unit}</small></div><div className="metric-sub">{sub}</div></section>;
}
export default function App() {
  const [code,setCode]=useState('');
  const [connected,setConnected]=useState(false);
  const [status,setStatus]=useState('Voer de code van je laptop in.');
  const [data,setData]=useState({speed:null,altitude:null,heading:null,updatedAt:null});
  const channel=useRef(null);
  async function connect(e) {
    e?.preventDefault();
    const clean=code.replace(/\D/g,'').slice(0,8);
    if(clean.length!==8){setStatus('De verbindingscode moet 8 cijfers hebben.');return;}
    if(!supabase){setStatus('Website niet geconfigureerd: Supabase-omgevingsvariabelen ontbreken.');return;}
    if(channel.current) await supabase.removeChannel(channel.current);
    setConnected(false); setStatus('Verbinden…');
    const ch=supabase.channel('pfd-'+clean,{config:{broadcast:{self:false}}});
    ch.on('broadcast',{event:'telemetry'},({payload})=>{
      setData({...payload,updatedAt:Date.now()}); setConnected(true); setStatus('Live gegevens ontvangen.');
    }).subscribe(s=>{
      if(s==='SUBSCRIBED') setStatus('Verbonden met kanaal. Wachten op gegevens van de laptop…');
      if(s==='CHANNEL_ERROR'||s==='TIMED_OUT') setStatus('Verbinding mislukt. Controleer de code en probeer opnieuw.');
    });
    channel.current=ch;
  }
  useEffect(()=>()=>{if(channel.current&&supabase) supabase.removeChannel(channel.current);},[]);
  const age=data.updatedAt?Math.max(0,Math.round((Date.now()-data.updatedAt)/1000)):null;
  return <main className="shell">
    <header><div className="brand"><div className="brand-mark">365</div><div><b>ATC365</b><span>LIVE FLIGHT INSTRUMENTS</span></div></div><div className={'connection '+(connected?'online':'')}><i/>{connected?'LIVE':'STANDBY'}</div></header>
    {!connected&&<form className="connect-card" onSubmit={connect}><Radio size={25}/><h1>Verbind met je laptop</h1><p>Start de PFD-app op je laptop, maak een telefooncode aan en voer die hieronder in.</p><label htmlFor="code">8-cijferige verbindingscode</label><input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="12345678" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,8))}/><button type="submit">Verbind</button><div className="status">{status}</div></form>}
    <section className="instrument-panel">
      <div className="panel-head"><div><span>ATC365 / PTFS</span><h2>PRIMARY FLIGHT DISPLAY</h2></div><Activity size={20}/></div>
      <div className="metrics"><Metric label="INDICATED AIRSPEED" value={data.speed==null?null:String(data.speed).padStart(3,'0')} unit="KT" sub="IAS"/><Metric label="ALTITUDE" value={data.altitude==null?null:String(data.altitude).padStart(5,'0')} unit="FT" sub="BARO"/><Metric label="HEADING" value={data.heading==null?null:String(data.heading).padStart(3,'0')} unit="°" sub="MAG"/></div>
      <div className="attitude"><div className="sky"/><div className="ground"/><div className="horizon"/><div className="aircraft">━╋━</div><span>ATTITUDE DATA NOT AVAILABLE YET</span></div>
      <div className="panel-foot"><span>PTFS DATA LINK</span><span>{connected?'CONNECTED':'NO DATA'}</span></div>
    </section>
    <div className="bottom-status"><span>{connected?<Signal size={15}/>:<SignalZero size={15}/>} {status}</span>{age!==null&&<span>Laatste update: {age}s geleden</span>}</div>
    <footer>ATC365 • EXPERIMENTEEL • NIET VOOR ECHTE VLUCHTOPERATIES</footer>
  </main>;
}