import React, { useEffect, useRef, useState } from 'react';
import { Camera, Settings2, Power, ScanLine } from 'lucide-react';
import { createWorker } from 'tesseract.js';
import { createClient } from '@supabase/supabase-js';

const defaults = {
  speed: { x: 0.02, y: 0.30, w: 0.13, h: 0.12 },
  altitude: { x: 0.83, y: 0.30, w: 0.15, h: 0.12 },
  heading: { x: 0.43, y: 0.83, w: 0.14, h: 0.10 }
};
const clamp = (v) => Math.max(0, Math.min(1, Number(v) || 0));
const parseNumber = (s) => {
  const match = String(s).replace(/[OQ]/g, '0').replace(/[Il]/g, '1').match(/\d{2,5}/);
  return match ? Number(match[0]) : null;
};

function Tape({ label, value, unit, side }) {
  const base = value == null ? 0 : Math.floor(value / (label === 'ALTITUDE' ? 100 : 10)) * (label === 'ALTITUDE' ? 100 : 10);
  return <section className={`scale ${side}`}>
    <div className="scale-title">{label === 'SPEED' ? 'SPEED' : 'ALT'}</div>
    <div className="scale-window"><div className="scale-ticks">
      {[-4,-3,-2,-1,0,1,2,3,4].map(n=><div className="scale-tick" key={n}><span>{value == null ? '—' : String(Math.max(0,base+n*(label==='ALTITUDE'?100:10))).padStart(label==='ALTITUDE'?5:3,'0')}</span><i/></div>)}
    </div><div className="value-box">{value == null ? '---' : String(value).padStart(label==='ALTITUDE'?5:3,'0')}<small>{unit}</small></div></div>
    {label==='ALTITUDE'&&<div className="baro">QNH <b>----</b></div>}
  </section>;
}
function PFD({ data, live }) {
  return <div className="pfd">
    <div className="fma"><div><small>A/THR</small><b>---</b></div><div><small>FMA</small><b>---</b></div><div><small>AP / FD</small><b>---</b></div><div><small>DATA LINK</small><b className={live?'live':''}>{live?'LIVE':'STBY'}</b></div></div>
    <Tape label="SPEED" value={data.speed} unit="KT" side="left"/>
    <Tape label="ALTITUDE" value={data.altitude} unit="FT" side="right"/>
    <div className="attitude-window"><div className="attitude-clip"><div className="attitude-sky"/><div className="attitude-earth"/><div className="attitude-horizon"/>
      <div className="pitch-ladder">{[-30,-20,-10,10,20,30].map(v=><div className="pitch-line" key={v} style={{top:`calc(50% + ${v*1.35}px)`}}><span>{Math.abs(v)}</span><i/><span>{Math.abs(v)}</span></div>)}</div>
    </div><svg className="aircraft-symbol" viewBox="0 0 300 90" aria-label="Aircraft reference symbol"><path d="M150 14 L156 40 L270 54 L270 65 L158 58 L160 76 L183 82 L183 87 L150 82 L117 87 L117 82 L140 76 L142 58 L30 65 L30 54 L144 40 Z" fill="none" stroke="#f1d64b" strokeWidth="5" strokeLinejoin="round"/></svg><div className="attitude-warning">PITCH / ROLL DATA UNAVAILABLE</div></div>
    <div className="heading"><span>HDG</span><div className="heading-strip">{[-3,-2,-1,0,1,2,3].map(n=><b key={n}>{data.heading==null?'—':String(((Math.round(data.heading/10)*10+n*10)%360+360)%360).padStart(3,'0')}</b>)}</div><strong>{data.heading==null?'---':String(data.heading).padStart(3,'0')}°</strong></div>
    <div className="pfd-footer"><span>FD</span><span>LS</span><span>QNH ----</span><span>ATC365 / PTFS</span></div>
  </div>;
}

export default function App() {
  const video = useRef(null), worker = useRef(null), stream = useRef(null), busy = useRef(false);
  const [devices,setDevices] = useState([]), [device,setDevice] = useState('');
  const [connected,setConnected] = useState(false), [status,setStatus] = useState('Selecteer OBS Virtual Camera.');
  const [data,setData] = useState({speed:null,altitude:null,heading:null});
  const [regions,setRegions] = useState(defaults), [interval,setIntervalValue] = useState(1200);
  const [settings,setSettings] = useState(true);
  const [phoneCode,setPhoneCode] = useState('');
  const [phoneStatus,setPhoneStatus] = useState('Niet verbonden');
  const phoneChannel = useRef(null);
  const supabaseRef = useRef(null);

  async function refresh() {
    try {
      const permission = await navigator.mediaDevices.getUserMedia({video:true,audio:false});
      permission.getTracks().forEach(t=>t.stop());
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
      setDevices(cams);
      const obs = cams.find(d=>/obs|virtual camera/i.test(d.label));
      if(obs) setDevice(obs.deviceId);
      setStatus(cams.length + ' camera(s) gevonden.');
    } catch { setStatus('Geen cameratoegang. Controleer Windows privacyinstellingen.'); }
  }
  useEffect(()=>{ refresh(); return ()=>{stream.current?.getTracks().forEach(t=>t.stop()); worker.current?.terminate();}; },[]);
  async function connect() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({video:{deviceId:device?{exact:device}:undefined},audio:false});
      stream.current=s; video.current.srcObject=s; await video.current.play();
      if(!worker.current) {
        worker.current=await createWorker('eng');
        await worker.current.setParameters({tessedit_char_whitelist:'0123456789'});
      }
      setConnected(true); setStatus('Camera verbonden. OCR wordt uitgevoerd.');
    } catch(e) { setStatus('Verbinding mislukt: '+e.message); }
  }
  function disconnect() {
    stream.current?.getTracks().forEach(t=>t.stop()); stream.current=null;
    setConnected(false); setStatus('Camera losgekoppeld.');
  }
  useEffect(()=>{
    if(!connected) return;
    let cancelled=false;
    const scan=async()=>{
      if(cancelled || busy.current || !video.current?.videoWidth || !worker.current) return;
      busy.current=true;
      try {
        const v=video.current, c=document.createElement('canvas'), ctx=c.getContext('2d');
        c.width=v.videoWidth; c.height=v.videoHeight; ctx.drawImage(v,0,0);
        const found={};
        for(const key of ['speed','altitude','heading']) {
          const r=regions[key], x=Math.round(r.x*c.width), y=Math.round(r.y*c.height);
          const w=Math.max(2,Math.round(r.w*c.width)), h=Math.max(2,Math.round(r.h*c.height));
          const crop=document.createElement('canvas'); crop.width=w*2; crop.height=h*2;
          crop.getContext('2d').drawImage(c,x,y,w,h,0,0,w*2,h*2);
          const result=await worker.current.recognize(crop);
          found[key]=parseNumber(result.data.text);
        }
        if(!cancelled) setData(found);
      } catch(e) { if(!cancelled) setStatus('OCR fout: '+e.message); }
      finally { busy.current=false; }
    };
    const id=setInterval(scan,interval); scan();
    return ()=>{cancelled=true;clearInterval(id);};
  },[connected,regions,interval]);

  async function startPhoneLink() {
    const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY;
    if(!url || !key) { setPhoneStatus('Supabase-config ontbreekt. Stel VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY in.'); return; }
    try {
      if(phoneChannel.current && supabaseRef.current) await supabaseRef.current.removeChannel(phoneChannel.current);
      const bytes=new Uint32Array(1); crypto.getRandomValues(bytes);
      const code=String(10000000+(bytes[0]%90000000));
      const client=createClient(url,key); supabaseRef.current=client;
      const channel=client.channel('pfd-'+code,{config:{broadcast:{ack:true}}});
      channel.subscribe(status=>{ if(status==='SUBSCRIBED') setPhoneStatus('Telefoonverbinding actief'); if(status==='CHANNEL_ERROR'||status==='TIMED_OUT') setPhoneStatus('Realtime-verbinding mislukt'); });
      phoneChannel.current=channel; setPhoneCode(code); setPhoneStatus('Verbinden met realtime…');
    } catch(e) { setPhoneStatus('Fout: '+e.message); }
  }
  async function stopPhoneLink() {
    if(phoneChannel.current && supabaseRef.current) await supabaseRef.current.removeChannel(phoneChannel.current);
    phoneChannel.current=null; setPhoneCode(''); setPhoneStatus('Niet verbonden');
  }
  useEffect(()=>{
    if(!phoneChannel.current || !phoneCode) return;
    phoneChannel.current.send({type:'broadcast',event:'telemetry',payload:{speed:data.speed,altitude:data.altitude,heading:data.heading,updatedAt:Date.now()}}).catch(()=>{});
  },[data,phoneCode]);
  useEffect(()=>()=>{ if(phoneChannel.current && supabaseRef.current) supabaseRef.current.removeChannel(phoneChannel.current); },[]);

  const edit=(key,field,value)=>setRegions(old=>({...old,[key]:{...old[key],[field]:clamp(value)}}));
  return <main className="app">
    <header><div className="brand"><b>ATC365</b><span>A320 PFD • PTFS TRACKING</span></div><div className="head-actions"><i className={connected?'on':''}/>{connected?'CONNECTED':'STANDBY'}<button onClick={()=>setSettings(!settings)}><Settings2 size={17}/></button></div></header>
    <div className="phone-link"><div><b>PHONE LIVE LINK</b><span>{phoneStatus}</span></div>{phoneCode ? <><strong>{phoneCode}</strong><button onClick={()=>navigator.clipboard.writeText(phoneCode)}>Kopieer code</button><button className="stop" onClick={stopPhoneLink}>Stop</button></> : <button className="connect" onClick={startPhoneLink}>Maak telefooncode</button>}</div>
    <div className="layout"><section className="main-display"><PFD data={data} live={connected}/><div className="status"><span><ScanLine size={14}/> OCR INPUT</span>{status}</div></section>
    {settings&&<aside className="settings"><h2><Camera size={16}/> VIDEO INPUT</h2><label>Camera source</label>
      <select value={device} onChange={e=>setDevice(e.target.value)}><option value="">Selecteer camera…</option>{devices.map(d=><option key={d.deviceId} value={d.deviceId}>{d.label||'Camera'}</option>)}</select>
      <div className="actions"><button onClick={refresh}>Ververs</button>{connected?<button className="stop" onClick={disconnect}><Power size={14}/> Stop</button>:<button className="connect" onClick={connect}><Power size={14}/> Connect</button>}</div>
      <hr/><h2><ScanLine size={16}/> OCR CALIBRATION</h2><p>Vul de relatieve positie in van de cijfers in de OBS-video. Waarden lopen van 0 tot 1.</p>
      {Object.keys(regions).map(key=><div className="region" key={key}><b>{key==='speed'?'Snelheid':key==='altitude'?'Hoogte':'Koers'}</b><div>{['x','y','w','h'].map(f=><label key={f}>{f.toUpperCase()}<input type="number" min="0" max="1" step="0.01" value={regions[key][f]} onChange={e=>edit(key,f,e.target.value)}/></label>)}</div></div>)}
      <label>OCR interval</label><select value={interval} onChange={e=>setIntervalValue(Number(e.target.value))}><option value="800">0,8 seconde</option><option value="1200">1,2 seconde</option><option value="2000">2 seconden</option><option value="3000">3 seconden</option></select>
      <p className="note">OBS Studio → Start Virtual Camera. Zorg dat PTFS in de OBS-output zichtbaar is. Kalibreer de vakken op de snelheids-, hoogte- en koerscijfers. Pitch/roll wordt nog niet herkend.</p>
    </aside>}</div>
    <video ref={video} className="hidden" muted playsInline/><footer>ATC365 • EXPERIMENTAL SOFTWARE • NOT FOR REAL-WORLD FLIGHT</footer>
  </main>;
}