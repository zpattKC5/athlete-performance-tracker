import test from 'node:test';
import assert from 'node:assert/strict';
import {metricValue,filterByDate,validateGoal,validateMeasurement,goalProgress,orderedMeasurements,exportSessionsCSV,exportAccountJSON} from '../src/core/progress.js';
const sessions=[{date:'2026-01-02',activity:'Strength',duration:30,intensity:5,notes:'Squats'},
 {date:'2026-01-10',activity:'Running',duration:45,intensity:7,notes:'Intervals'},
 {date:'2026-02-03',activity:'Running',duration:60,intensity:9,notes:'=HYPERLINK("bad")'}];
test('strategy selects session, duration and intensity aggregations',()=>{
 assert.equal(metricValue(sessions,'sessions'),3);assert.equal(metricValue(sessions,'minutes'),135);
 assert.equal(metricValue(sessions,'intensity'),7);
 assert.throws(()=>metricValue(sessions,'unsafe'),/Unsupported/);
});
test('goal validation, percent computation and malformed targets',()=>{
 assert.deepEqual(validateGoal({title:'Run more',metric:'sessions',target:5,dueDate:''}),
  {title:'Run more',metric:'sessions',target:5,dueDate:''});
 assert.equal(goalProgress({metric:'sessions',target:6},sessions).percent,50);
 assert.throws(()=>validateGoal({title:'',metric:'sessions',target:3}),/title/);
 assert.throws(()=>validateGoal({title:'Run',metric:'sessions',target:0}),/target/);
 assert.throws(()=>validateGoal({title:'Run',metric:'sessions',target:2,dueDate:'2026-02-30'}),/date/);
});
test('date and activity search includes boundaries, validates ranges',()=>{
 assert.equal(filterByDate(sessions,'2026-01-01','2026-01-31').length,2);
 assert.equal(filterByDate(sessions,'','', 'run').length,2);
 assert.equal(filterByDate(sessions,'2026-01-10','2026-01-10').length,1);
 assert.throws(()=>filterByDate(sessions,'2026-03-01','2026-02-01'),/before/);
});
test('measurements validate date and numeric results, sort chronologically',()=>{
 const v=validateMeasurement({metric:'Vertical jump',value:33,unit:'cm',date:'2026-02-01'},'2026-02-10');
 assert.equal(v.value,33);
 assert.throws(()=>validateMeasurement({metric:'Jump',value:'abc',unit:'cm',date:'2026-02-01'},'2026-02-10'),/number/);
 assert.throws(()=>validateMeasurement({metric:'Jump',value:4,unit:'cm',date:'2026-02-30'},'2026-03-10'),/date/);
 assert.deepEqual(orderedMeasurements([{date:'2026-02-01',metric:'Jump'},{date:'2026-01-01',metric:'Jump'}],'Jump').map(x=>x.date),['2026-01-01','2026-02-01']);
});
test('CSV export has column names, date bounds and formula injection protection',()=>{
 const csv=exportSessionsCSV(sessions,'2026-02-01','2026-02-28');
 assert.match(csv,/Duration \(minutes\)/);assert.match(csv,/HYPERLINK/);assert.match(csv,/\x27=HYPERLINK/);
 assert.throws(()=>exportSessionsCSV(sessions,'2025-01-01','2025-01-30'),/No sessions/);
});
test('personal data export requires signed-in account-shaped data',()=>{
 const raw=exportAccountJSON({username:'athlete@example.com',sessions,goals:[]});
 assert.equal(JSON.parse(raw).account.sessions.length,3);
 assert.throws(()=>exportAccountJSON({sessions}),/Sign in/);
});
