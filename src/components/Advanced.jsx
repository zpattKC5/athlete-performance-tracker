import React, {useMemo,useState} from 'react';
import {validateGoal,validateMeasurement,goalProgress,orderedMeasurements,
  filterByDate,exportSessionsCSV,exportAccountJSON} from '../core/progress.js';

const today=()=>{const d=new Date(),pad=x=>String(x).padStart(2,'0');return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
const seedGoal={title:'',metric:'sessions',target:'8',dueDate:''};
const seedMeasure={metric:'40-yard dash',value:'',unit:'seconds',date:today()};
function download(content,filename,mime) {
  const blob = new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();
  URL.revokeObjectURL(url);
}
function Form({title,children,onSubmit,busy}) {
  return <form className="surface advanced-form" onSubmit={onSubmit}><h2>{title}</h2>{children}
    <button className="btn btn-primary" disabled={busy} type="submit">Save →</button></form>;
}
export function GoalsPanel({data,onSave,busy}) {
  const [input,setInput]=useState(seedGoal),[editing,setEditing]=useState(null),[message,setMessage]=useState('');
  const goals=data.goals || [];
  async function submit(e) {
    e.preventDefault();
    try {
      const clean=validateGoal(input);
      const next=editing
        ? goals.map(g=>g.id===editing?{...g,...clean}:g)
        : [...goals,{...clean,id:crypto.randomUUID(),status:'active',createdAt:new Date().toISOString()}];
      await onSave({...data,goals:next});setInput(seedGoal);setEditing(null);setMessage('Goal saved.');
    }catch(error){setMessage(error.message);}
  }
  async function change(id,status){
    try{await onSave({...data,goals:goals.map(g=>g.id===id?{...g,status}:g)});setMessage('Goal updated.');}
    catch(error){setMessage(error.message);}
  }
  return <section><div className="page-heading"><div><span className="eyebrow">SPRINT 2 / GOAL TRACKING</span>
    <h1>Training <em>goals.</em></h1><p>Set realistic targets and watch your progress grow.</p></div></div>
    <Form title={editing?'Edit goal':'Create a goal'} onSubmit={submit} busy={busy}>
      <div className="form-grid">
        <label className="field">Goal title<input required minLength="2" maxLength="80" value={input.title} onChange={e=>setInput({...input,title:e.target.value})} placeholder="e.g. Consistent workouts"/></label>
        <label className="field">Target metric<select value={input.metric} onChange={e=>setInput({...input,metric:e.target.value})}><option value="sessions">Workout sessions</option><option value="minutes">Training minutes</option><option value="intensity">Average intensity</option></select></label>
        <label className="field">Target value<input required type="number" min=".1" max="100000" step="any" value={input.target} onChange={e=>setInput({...input,target:e.target.value})}/></label>
        <label className="field">Target date (optional)<input type="date" value={input.dueDate} onChange={e=>setInput({...input,dueDate:e.target.value})}/></label>
      </div>{editing&&<button className="text-button" type="button" onClick={()=>{setEditing(null);setInput(seedGoal);}}>Cancel editing</button>}
    </Form>
    {message&&<p role="status" className="inline-message">{message}</p>}
    <div className="section-header"><h2>My goals ({goals.length})</h2></div>
    {goals.length===0?<p className="empty">No goals yet. Add your first target above.</p>:
      <div className="stack-cards">{goals.map(g=>{const progress=goalProgress(g,data.sessions);return <article className="surface item-card" key={g.id}>
        <div className="item-heading"><h3>{g.title}</h3><span className="intensity">{g.status}</span></div>
        <p>{progress.current} / {g.target} {g.metric} {g.dueDate?'· due '+g.dueDate:''}</p>
        <div className="progress-track"><div style={{width:progress.percent+'%'}}/></div><small>{progress.percent}% of target</small>
        <div className="item-actions"><button className="btn btn-secondary" onClick={()=>{setEditing(g.id);setInput({title:g.title,metric:g.metric,target:String(g.target),dueDate:g.dueDate});}}>Edit</button>
        {g.status==='active'?<><button className="btn btn-secondary" onClick={()=>change(g.id,'completed')}>Complete</button><button className="btn btn-secondary" onClick={()=>change(g.id,'archived')}>Archive</button></>:<button className="btn btn-secondary" onClick={()=>change(g.id,'active')}>Reactivate</button>}</div>
      </article>;})}</div>}
  </section>;
}
export function MeasurementsPanel({data,onSave,busy}) {
  const [input,setInput]=useState(seedMeasure),[chosen,setChosen]=useState(''),[message,setMessage]=useState('');
  const items=data.measurements || [];
  const metricNames=[...new Set(items.map(x=>x.metric))];
  const filtered=useMemo(()=>orderedMeasurements(items,chosen),[items,chosen]);
  async function submit(e){e.preventDefault();try{
    const valid=validateMeasurement(input,today());
    await onSave({...data,measurements:[...items,{id:crypto.randomUUID(),...valid}]});
    setInput(seedMeasure);setMessage('Measurement saved.');
  }catch(error){setMessage(error.message);}}
  return <section><div className="page-heading"><div><span className="eyebrow">SPRINT 2 / PERFORMANCE METRICS</span><h1>Performance <em>results.</em></h1>
    <p>Record measurable results and compare previous entries.</p></div></div>
    <Form title="Record a measurement" onSubmit={submit} busy={busy}><div className="form-grid">
      <label className="field">Metric name<input required minLength="2" maxLength="60" value={input.metric} onChange={e=>setInput({...input,metric:e.target.value})} placeholder="e.g. Vertical jump"/></label>
      <label className="field">Value<input required type="number" min="0" step="any" value={input.value} onChange={e=>setInput({...input,value:e.target.value})}/></label>
      <label className="field">Unit<input required maxLength="16" value={input.unit} onChange={e=>setInput({...input,unit:e.target.value})} placeholder="seconds, cm, kg"/></label>
      <label className="field">Date<input required type="date" max={today()} value={input.date} onChange={e=>setInput({...input,date:e.target.value})}/></label>
    </div></Form>
    {message&&<p className="inline-message" role="status">{message}</p>}
    <div className="section-header"><h2>Measurement history</h2><label className="field">View metric<select value={chosen} onChange={e=>setChosen(e.target.value)}><option value="">All measurements</option>{metricNames.map(x=><option key={x}>{x}</option>)}</select></label></div>
    {filtered.length?<div className="session-list">{filtered.map(m=><div className="session-row" key={m.id}><div className="session-detail"><strong>{m.metric}</strong><span>{m.date}</span></div><b>{m.value} {m.unit}</b></div>)}</div>:<p className="empty">No measurements for this selection.</p>}
  </section>;
}
export function ReportsPanel({data,onSave}) {
  const [from,setFrom]=useState(''),[to,setTo]=useState(''),[search,setSearch]=useState(''),[message,setMessage]=useState('');
  let matches=[],filterError='';
  try{matches=filterByDate(data.sessions,from,to,search);}catch(error){filterError=error.message;}
  const generate=()=>{try{download(exportSessionsCSV(data.sessions,from,to),'stride-training-report.csv','text/csv;charset=utf-8');setMessage('CSV report exported.');}catch(error){setMessage(error.message);}};
  return <section><div className="page-heading"><div><span className="eyebrow">SPRINT 3 / REPORTING</span><h1>Training <em>reports.</em></h1><p>Search your sessions and export a date-range CSV report.</p></div></div>
    <div className="surface advanced-form"><h2>Filter training history</h2><div className="form-grid">
      <label className="field">From date<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label className="field">To date<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
      <label className="field">Activity contains<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="e.g. Strength"/></label></div>
      <div className="item-actions"><button className="btn btn-primary" disabled={!!filterError} onClick={generate}>Export CSV</button><button className="btn btn-secondary" onClick={()=>{setFrom('');setTo('');setSearch('');setMessage('');}}>Clear filters</button></div>
      {filterError&&<p role="alert" className="error">{filterError}</p>}{message&&<p role="status" className="inline-message">{message}</p>}
    </div><div className="section-header"><h2>{matches.length} matching session{matches.length===1?'':'s'}</h2></div>
    {matches.length?<div className="session-list">{matches.map(s=><div className="session-row" key={s.id}><div className="session-detail"><strong>{s.activity}</strong><span>{s.date}{s.notes?' · '+s.notes:''}</span></div><div>{s.duration} min · {s.intensity}/10</div></div>)}</div>:<p className="empty">No sessions match these filters.</p>}
  </section>;
}
export function PrivacyPanel({data,onDelete}) {
  const [phrase,setPhrase]=useState(''),[message,setMessage]=useState('');
  function exportData(){
    try{download(exportAccountJSON(data),'stride-personal-data.json','application/json');setMessage('Personal data export downloaded.');}
    catch(error){setMessage(error.message);}
  }
  function removeAccount(){
    if(phrase!=='DELETE MY ACCOUNT'){setMessage('Type the confirmation phrase exactly.');return;}
    if(!window.confirm('Permanently delete this browser-local account and all training data?'))return;
    onDelete();
  }
  return <section><div className="page-heading"><div><span className="eyebrow">SPRINT 3 / DATA CONTROL</span><h1>Privacy & <em>data.</em></h1><p>Review and control the data on this device.</p></div></div>
    <div className="surface advanced-form"><h2>Your saved information</h2>
      <p><b>Account email:</b> {data.username}</p><p><b>Profile:</b> {data.profile?.displayName||'Not provided'} · {data.profile?.sport||'No sport set'}</p>
      <p><b>Training sessions:</b> {data.sessions.length}</p><p><b>Goals:</b> {(data.goals||[]).length} · <b>Measurements:</b> {(data.measurements||[]).length}</p>
      <p>Your records are encrypted on this device, not stored on a server. Export the decrypted data before clearing your browser's storage.</p>
      <button className="btn btn-primary" onClick={exportData}>Download my data (JSON)</button>
    </div>
    <div className="surface advanced-form"><h2>Delete local account</h2><p>This removes the browser-local account, profile, workouts, goals and measurements. It cannot be undone.</p>
      <label className="field">Type DELETE MY ACCOUNT to confirm<input value={phrase} onChange={e=>setPhrase(e.target.value)} placeholder="DELETE MY ACCOUNT"/></label>
      <button className="btn btn-secondary" disabled={phrase!=='DELETE MY ACCOUNT'} onClick={removeAccount}>Permanently delete account</button>
    </div>{message&&<p role="status" className="inline-message">{message}</p>}
  </section>;
}
