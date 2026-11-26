import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeQuestion,checkAnswer} from '../lib/engine.js';
const read=n=>JSON.parse(readFileSync(new URL('../data/'+n+'.json',import.meta.url)));
const c=read('course'),e=read('exercises'),a=read('materials-20261126-audit'),old=read('materials-20261104-audit');
const section=ref=>{const[u,s]=ref.split('/');return c.units.find(x=>x.id===u)?.sections.find(x=>x.id===s);};
test('four uploads account for all pages and distinguish identical previous integrations from new material',()=>{
 assert.equal(a.documents.length,4);
 assert.deepEqual(a.documents.map(d=>d.pageCount),[131,89,112,75]);
 for(const d of a.documents){
  assert.match(d.sha256,/^[a-f0-9]{64}$/);
  const expected=Array.from({length:d.pageCount},(_,i)=>i+1);
  assert.deepEqual(d.pages.map(p=>p.page),expected);
  assert.deepEqual(d.groups.flatMap(g=>Array.from({length:g.to-g.from+1},(_,i)=>g.from+i)),expected,d.file);
  if(d.status==='unchanged-previous-integration')assert.deepEqual(d.groups,old.documents.find(x=>x.sha256===d.sha256).groups);
  for(const g of d.groups){
   if(g.status==='non-instructional'){assert.equal(g.refs.length,0);continue;}
   assert.ok(g.refs.length&&g.questionIds.length,g.topic);
   for(const ref of g.refs)assert.ok(section(ref),ref);
   for(const id of g.questionIds)assert.ok(e.questions.some(q=>q.id===id&&g.refs.includes(q.help)),id);
   for(const p of d.pages.filter(p=>p.page>=g.from&&p.page<=g.to))assert.deepEqual(p.refs,g.refs);
  }
 }
 assert.equal(a.documents.filter(d=>d.status==='unchanged-previous-integration').length,2);
 assert.equal(a.currentSyllabusConfirmed,false);
 assert.equal(c.checkpoint.status,'paused');
 assert.match(a.programme.notCertified.join(' '),/75/);
});
test('every new teaching section has four distinct diagnostic questions, examples, internal help and programme mapping',()=>{
 assert.equal(a.unitIds.length,14);assert.equal(a.refs.length,53);assert.equal(a.questionIds.length,212);
 const exam=c.exams.find(x=>x.id===a.programme.examId);
 for(const id of a.unitIds)assert.ok(exam.modules.find(m=>m.id==='pedagogia').unitIds.includes(id));
 for(const ref of a.refs){
  const s=section(ref);assert.ok(s.text.join(' ').split(/\s+/).length>=100,ref);
  assert.ok(s.example&&s.takeaway);
  assert.ok(exam.programme.topics.some(t=>t.refs.includes(ref)),ref);
  const qs=e.questions.filter(q=>a.questionIds.includes(q.id)&&q.help===ref);
  assert.equal(qs.length,4,ref);assert.equal(new Set(qs.map(q=>q.prompt)).size,4);
  assert.ok(qs.some(q=>q.level==='fondamenti')&&qs.some(q=>q.level==='applicazione'));
  for(const q of qs){
   for(const seed of [0,26,2026])assert.ok(checkAnswer(makeQuestion(q,seed),q.answer).correct);
   for(const o of q.options.filter(o=>o.id!==q.answer)){assert.equal(o.help,ref);assert.ok(o.feedback.length>20);assert.equal(checkAnswer(makeQuestion(q,26),o.id).correct,false);}
  }
 }
});
test('source corrections remain explicit and the delivery never includes uploaded attachments',()=>{
 const text=r=>section('pedagogia-'+r).text.join(' ');
 assert.match(text('insegnare/livelli'),/non identità rigorosa/);
 assert.match(text('affetti/ledoux'),/non.*riflessione cosciente/);
 assert.match(text('intelligenze/interazione'),/non indica la percentuale/);
 assert.match(text('intelligenze/gardner'),/non coincide con gli stili/);
 assert.match(text('autorita/schismogenesi'),/non sono.*sinonimi di conflitto/);
 assert.match(text('liberta/autogestione'),/Georges Lapassade/);
 assert.match(text('famiglia/doppio-legame'),/non è ogni contraddizione occasionale/);
 assert.match(text('scuola-senso/valori'),/non una diagnosi unanime/);
 const payload=JSON.stringify({c,e});
 for(const d of a.documents)assert.ok(!payload.includes(d.file),d.file);
 assert.doesNotMatch(payload,/data:application\/(pdf|vnd\.openxmlformats)/);
});
