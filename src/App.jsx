import React, { useMemo, useState } from 'react';
import { createVaultRepository } from './data/vaultRepository.js';
import { validateProfile, validateSession } from './core/validation.js';
import { makeSession, sortSessions, summarizeSessions, durationLabel } from './core/workouts.js';
import {GoalsPanel, MeasurementsPanel, ReportsPanel, PrivacyPanel} from './components/Advanced.jsx';
import {filterByDate} from './core/progress.js';

const repository = createVaultRepository();
const today = () => {
  const d = new Date();
  const pad = value => String(value).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
};
const initialWorkout = () => ({ date: today(), activity: 'Strength training', duration: '45', intensity: '6', notes: '' });

function Icon({ name, size = 20 }) {
  const paths = {
    activity: <><path d="M3 12h4l3-7 4 14 3-7h4"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>,
    flame: <><path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 3-3 3-3 3C14 6 11 3 9 2c0 4-1 6-3 9-4 6 0 11 6 11Z"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c1-7 15-7 16 0"/></>,
    shield: <><path d="m12 2 8 4v6c0 5-3 8-8 10-5-2-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
    logout: <><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M15 7l5 5-5 5M20 12H9"/></>,
    chart: <><path d="M4 19V5M4 19h16M8 15l4-5 3 2 4-7"/></>,
    trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v5M16 3v5M3 11h18"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function Brand() {
  return <div className="brand"><div className="brand-mark"><Icon name="activity" size={22}/></div><span>stride<span className="brand-dot">.</span></span></div>;
}
function FormField({ label, children }) { return <label className="field"><span>{label}</span>{children}</label>; }

function AuthPage({ hasAccount, onAuthenticate, busy, error }) {
  const [mode,setMode] = useState(hasAccount ? 'login':'register');
  const [username,setUsername] = useState('');
  const [password,setPassword] = useState('');
  return <div className="auth-page">
    <div className="auth-intro">
      <Brand />
      <span className="eyebrow"><span className="green-pip"/> YOUR TRAINING, IN FOCUS</span>
      <h1>Every session<br/><em>moves you forward.</em></h1>
      <p>One place to track your training, see your progress, and stay consistent. Built for athletes who show up.</p>
      <div className="feature-pills"><span><Icon name="shield" size={16}/> Private by design</span><span><Icon name="chart" size={16}/> Track real progress</span></div>
      <div className="auth-motif"><div className="motif-grid"/><div className="motif-line"><svg viewBox="0 0 470 160" preserveAspectRatio="none"><path d="M0 140 C 60 115 75 115 110 126 S 180 90 218 90 S 286 112 324 48 S 415 84 470 10" stroke="#adfc7b" strokeWidth="3" fill="none"/></svg></div></div>
    </div>
    <main className="auth-panel">
      <div className="auth-panel-inner">
        <span className="subtle-heading">THE ATHLETE WORKSPACE</span>
        <h2>{mode === 'register' ? 'Start your journey.' : 'Welcome back.'}</h2>
        <p className="form-intro">{mode === 'register' ? 'Create a private account on this device.' : 'Pick up where you left off.'}</p>
        <form onSubmit={e=>{e.preventDefault();onAuthenticate(mode,username,password);}} className="stack">
          <FormField label="Email address"><input autoComplete="username" required maxLength="254" value={username} onChange={e=>setUsername(e.target.value)} placeholder="e.g. athlete@example.com"/></FormField>
          <FormField label="Password"><input type="password" autoComplete={mode === 'register' ? 'new-password':'current-password'} required minLength={mode === 'register' ? 12:1} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode === 'register' ? 'At least 12 characters':'Enter your password'}/></FormField>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create my account':'Sign in'} <span>→</span></button>
        </form>
        <p className="auth-switch">{mode === 'register' ? 'Already have an account on this device?' : 'New to Stride?'} <button type="button" className="text-button" onClick={()=>setMode(mode === 'register' ? 'login':'register')}>{mode === 'register' ? 'Sign in':'Create an account'}</button></p>
        <div className="privacy-note"><Icon name="shield" size={18}/><span>Private, device-local MVP. Your training data is encrypted in this browser; it does not sync across devices. Clearing browser data removes it.</span></div>
      </div>
    </main>
  </div>;
}

function Dashboard({data,onSave,onLogout,onDelete,busy,error,clearError}) {
  const [section,setSection] = useState('overview');
  const [profile,setProfile] = useState(data.profile || {displayName:'',sport:'Running',level:'Recreational',preferredUnits:'metric'});
  const [workout,setWorkout] = useState(initialWorkout);
  const [showSession,setShowSession] = useState(false);
  const [notice,setNotice] = useState('');
  const [period,setPeriod] = useState('all');
  const periodSessions = useMemo(()=>{
    if(period==='all')return data.sessions;
    const start=new Date(); start.setDate(start.getDate()-Number(period));
    return filterByDate(data.sessions,start.toISOString().slice(0,10));
  },[data.sessions,period]);
  const stats = useMemo(()=>summarizeSessions(periodSessions),[periodSessions]);
  const sorted = useMemo(()=>sortSessions(data.sessions),[data.sessions]);
  const name = data.profile?.displayName || data.username;
  const saveProfile = async e => {e.preventDefault(); try {const clean=validateProfile(profile); await onSave({...data,profile:clean});setNotice('Profile updated successfully.');clearError();setSection('overview');}catch(err){clearError();setNotice(err.message);} };
  const addSession = async e => {e.preventDefault();try {validateSession(workout,today());const session=makeSession(workout);await onSave({...data,sessions:[...data.sessions,session]});setWorkout(initialWorkout());setShowSession(false);setNotice('Training session saved successfully.');clearError();}catch(err){setNotice(err.message);} };
  const removeSession = async id => {if(!window.confirm('Delete this training session?'))return;try {await onSave({...data,sessions:data.sessions.filter(s=>s.id!==id)});setNotice('Session deleted.');}catch(err){setNotice(err.message);}};
  return <div className="app-shell">
    <aside className="sidebar">
      <Brand/>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        <button className={'nav-item '+(section==='overview'?'active':'')} onClick={()=>{setSection('overview');setNotice('');}}><Icon name="chart"/> Overview</button>
        <button className={'nav-item '+(section==='training'?'active':'')} onClick={()=>{setSection('training');setNotice('');}}><Icon name="activity"/> Training log</button>
        <button className={'nav-item '+(section==='profile'?'active':'')} onClick={()=>{setSection('profile');setNotice('');}}><Icon name="user"/> Athlete profile</button>
        <button className={'nav-item '+(section==='goals'?'active':'')} onClick={()=>setSection('goals')}><Icon name="chart"/> Training goals</button>
        <button className={'nav-item '+(section==='measurements'?'active':'')} onClick={()=>setSection('measurements')}><Icon name="activity"/> Measurements</button>
        <button className={'nav-item '+(section==='reports'?'active':'')} onClick={()=>setSection('reports')}><Icon name="calendar"/> Reports</button>
        <button className={'nav-item '+(section==='privacy'?'active':'')} onClick={()=>setSection('privacy')}><Icon name="shield"/> Privacy & data</button>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-private"><Icon name="shield" size={18}/><span>Stored privately on<br/>this device</span></div><button className="nav-item logout" onClick={onLogout}><Icon name="logout"/> Sign out</button></div>
    </aside>
    <div className="main-area">
      <header className="topbar"><span>ATHLETE DASHBOARD <span className="topbar-slash">/</span> {section.charAt(0).toUpperCase()+section.slice(1)}</span><div className="avatar" title={name}>{name.slice(0,2).toUpperCase()}</div></header>
      <main className="page-content">
        {section === 'overview' && <>
          <div className="page-heading"><div><span className="eyebrow"><span className="green-pip"/> YOUR PERFORMANCE HUB</span><h1>Keep showing up, <em>{name.split(' ')[0]}.</em></h1><p>Small steps add up. Here's your training at a glance.</p></div><button className="btn btn-primary" onClick={()=>{setSection('training');setShowSession(true);setNotice('');}}><Icon name="plus" size={17}/> Log a workout</button></div>
          <div className="section-header"><label className="field">Summary period <select value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label></div>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>TOTAL SESSIONS</span><span className="stat-icon"><Icon name="activity"/></span></div><strong>{stats.workouts}</strong><small>Workouts logged</small></div>
            <div className="stat-card"><div className="stat-top"><span>TRAINING TIME</span><span className="stat-icon"><Icon name="clock"/></span></div><strong>{durationLabel(stats.totalMinutes)}</strong><small>Total time invested</small></div>
            <div className="stat-card"><div className="stat-top"><span>AVG. INTENSITY</span><span className="stat-icon"><Icon name="flame"/></span></div><strong>{stats.averageIntensity}<small className="stat-suffix"> / 10</small></strong><small>Across all sessions</small></div>
          </div>
          <div className="section-header"><div><h2>Recent activity</h2><p>Your latest training sessions</p></div><button className="text-button" onClick={()=>setSection('training')}>View all →</button></div>
          <SessionList items={sorted.slice(0,4)} onDelete={removeSession} emptyText="Your journey starts with one session. Log your first workout to see it here."/>
          <div className="motto"><span>01 / KEEP MOVING</span><h3>Progress is built <em>one session at a time.</em></h3><p>Stay consistent. Trust the process.</p></div>
        </>}
        {section === 'training' && <>
          <div className="page-heading"><div><span className="eyebrow"><span className="green-pip"/> THE WORK</span><h1>Your training <em>log.</em></h1><p>Keep a record of every session and see how far you've come.</p></div><button className="btn btn-primary" onClick={()=>{setShowSession(!showSession);setNotice('');}}><Icon name="plus" size={17}/> {showSession?'Close form':'New session'}</button></div>
          {showSession && <form className="surface workout-form" onSubmit={addSession}>
            <div className="form-heading"><h2>Log a training session</h2><p>Capture the details that matter.</p></div>
            <div className="form-grid">
              <FormField label="Date"><input type="date" required max={today()} value={workout.date} onChange={e=>setWorkout({...workout,date:e.target.value})}/></FormField>
              <FormField label="Activity"><input required minLength="2" maxLength="50" value={workout.activity} onChange={e=>setWorkout({...workout,activity:e.target.value})} placeholder="e.g. Sprint intervals"/></FormField>
              <FormField label="Duration (minutes)"><input type="number" min="1" max="600" required value={workout.duration} onChange={e=>setWorkout({...workout,duration:e.target.value})}/></FormField>
              <FormField label="Intensity (1–10)"><input type="number" min="1" max="10" required value={workout.intensity} onChange={e=>setWorkout({...workout,intensity:e.target.value})}/></FormField>
            </div>
            <FormField label="Notes (optional)"><textarea maxLength="300" rows="3" value={workout.notes} onChange={e=>setWorkout({...workout,notes:e.target.value})} placeholder="How did the session go?"/></FormField>
            <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={()=>setShowSession(false)}>Cancel</button><button disabled={busy} type="submit" className="btn btn-primary">Save session →</button></div>
          </form>}
          <div className="section-header"><div><h2>Workout history</h2><p>{sorted.length} recorded session{sorted.length===1?'':'s'}</p></div></div>
          <SessionList items={sorted} onDelete={removeSession} emptyText="No sessions logged yet. Choose New session to get started."/>
        </>}
        {section === 'profile' && <>
          <div className="page-heading"><div><span className="eyebrow"><span className="green-pip"/> BEHIND THE NUMBERS</span><h1>Athlete <em>profile.</em></h1><p>Set up your training identity.</p></div></div>
          <form className="surface profile-form" onSubmit={saveProfile}>
            <div className="form-heading"><h2>Your details</h2><p>This information is saved locally with your encrypted training data.</p></div>
            <FormField label="Display name"><input required minLength="2" maxLength="60" value={profile.displayName} onChange={e=>setProfile({...profile,displayName:e.target.value})} placeholder="Your name"/></FormField>
            <FormField label="Primary sport"><input required maxLength="40" value={profile.sport} onChange={e=>setProfile({...profile,sport:e.target.value})} placeholder="e.g. Track & field"/></FormField>
            <FormField label="Experience level"><select value={profile.level} onChange={e=>setProfile({...profile,level:e.target.value})}><option>Recreational</option><option>High school</option><option>College</option><option>Competitive</option></select></FormField>
            <FormField label="Preferred units"><select value={profile.preferredUnits || 'metric'} onChange={e=>setProfile({...profile,preferredUnits:e.target.value})}><option value="metric">Metric (km, kg)</option><option value="imperial">Imperial (mi, lb)</option></select></FormField>
            <div className="form-actions"><button disabled={busy} type="submit" className="btn btn-primary">Save profile →</button></div>
          </form>
        </>}
        {section === 'goals' && <GoalsPanel data={data} onSave={onSave} busy={busy}/>}
        {section === 'measurements' && <MeasurementsPanel data={data} onSave={onSave} busy={busy}/>}
        {section === 'reports' && <ReportsPanel data={data}/>}
        {section === 'privacy' && <PrivacyPanel data={data} onDelete={onDelete}/>}
        {(notice || error) && <div className={'toast '+(error?'error-toast':'')} role="status">{error || notice}<button onClick={()=>{setNotice('');clearError();}} aria-label="Dismiss message">×</button></div>}
      </main>
    </div>
  </div>;
}

function SessionList({ items, onDelete, emptyText }) {
  if (!items.length) return <div className="empty"><div className="empty-icon"><Icon name="activity" size={29}/></div><h3>No sessions just yet</h3><p>{emptyText}</p></div>;
  return <div className="session-list">{items.map(item=><div className="session-row" key={item.id}>
    <div className="session-badge"><Icon name="activity" size={20}/></div>
    <div className="session-detail"><strong>{item.activity}</strong><span><Icon name="calendar" size={14}/> {new Date(item.date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}{item.notes?' · '+item.notes:''}</span></div>
    <div className="session-metrics"><span><Icon name="clock" size={15}/> {item.duration} min</span><span className="intensity">Intensity {item.intensity}/10</span></div>
    <button className="icon-button" type="button" onClick={()=>onDelete(item.id)} aria-label={'Delete '+item.activity+' session'} title="Delete session"><Icon name="trash" size={17}/></button>
  </div>)}</div>;
}

export default function App() {
  const [accountExists,setAccountExists] = useState(()=>repository.hasAccount());
  const [session,setSession] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const authenticate = async (mode,username,password) => {
    setBusy(true);setError('');
    try {const unlocked=mode==='register' ? await repository.register(username,password) : await repository.login(username,password);setAccountExists(true);setSession(unlocked);}
    catch(err){setError(err.message || 'Unable to sign in.');}
    finally{setBusy(false);}
  };
  const save = async next => {
    setBusy(true);setError('');
    try {await repository.save(next,session.key);setSession(prev=>({...prev,data:next}));}
    catch(err){setError(err.message || 'Unable to save data.');throw err;}
    finally{setBusy(false);}
  };
  const deleteAccount=()=>{repository.deleteAccount();setSession(null);setAccountExists(false);setError('');};
  return session ? <Dashboard data={session.data} busy={busy} onSave={save} onDelete={deleteAccount} error={error} clearError={()=>setError('')} onLogout={()=>{setSession(null);setError('');}}/> : <AuthPage hasAccount={accountExists} onAuthenticate={authenticate} busy={busy} error={error}/>;
}
