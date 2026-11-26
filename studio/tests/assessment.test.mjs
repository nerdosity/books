import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessmentQuestions,selectDefinitions} from '../lib/curriculum.js';
import {random,makeQuestion,checkAnswer} from '../lib/engine.js';
const c=JSON.parse(readFileSync(new URL('../data/course.json',import.meta.url)));
const e=JSON.parse(readFileSync(new URL('../data/exercises.json',import.meta.url)));
const defs=[...e.questions,...e.templates];
test('every exam offers 30 unique multiple-choice items sampled from its entire bank',()=>{
 const original=JSON.stringify(defs);
 for(const exam of c.exams){
  const pool=selectDefinitions(c,defs,{exam:exam.id}).filter(q=>q.type==='choice');
  const all=new Set(pool.map(q=>q.id)),seen=new Set(),orders=new Set();
  assert.ok(pool.length>=30);
  for(let seed=0;seed<300;seed++){
   const sample=assessmentQuestions(c,defs,exam.id,random(seed));
   assert.equal(sample.length,30);assert.equal(new Set(sample.map(q=>q.id)).size,30);
   assert.ok(sample.every(q=>all.has(q.id)&&q.type==='choice'));
   sample.forEach(q=>seen.add(q.id));orders.add(sample.map(q=>q.id).join(','));
  }
  assert.deepEqual(seen,all,exam.id+' inaccessible bank questions');
  assert.ok(orders.size>290,exam.id+' fixed question order');
 }
 assert.equal(JSON.stringify(defs),original);
 assert.deepEqual(assessmentQuestions(c,defs,'unknown'),[]);
});
test('shuffled options retain stable answer identities and the same seed restores their order',()=>{
 for(const exam of c.exams){
  for(const q of assessmentQuestions(c,defs,exam.id,random(26))){
   const orders=new Set();
   for(let seed=0;seed<15;seed++){
    const item=makeQuestion(q,seed);orders.add(item.options.map(o=>o.id).join(','));
    assert.deepEqual(item.options,makeQuestion(q,seed).options);
    assert.ok(checkAnswer(item,q.answer).correct);
    for(const o of item.options.filter(o=>o.id!==q.answer))assert.equal(checkAnswer(item,o.id).correct,false);
   }
   assert.ok(orders.size>1,q.id);
  }
 }
});
