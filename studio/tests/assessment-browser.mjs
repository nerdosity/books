// Run after npm run build; uses the existing optional Playwright installation.
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {outputFile} from '../scripts/build.mjs';
import {STORAGE_KEY,freshState,validateState} from '../lib/state.js';
import {selectDefinitions} from '../lib/curriculum.js';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const c=JSON.parse(await readFile(new URL('../data/course.json',import.meta.url),'utf8'));
const e=JSON.parse(await readFile(new URL('../data/exercises.json',import.meta.url),'utf8'));
const url=pathToFileURL(outputFile).href;
const artifacts=fileURLToPath(new URL('../.local/assessment/',import.meta.url));await mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
try{
 const ctx=await browser.newContext({offline:true,viewport:{width:390,height:844}}),page=await ctx.newPage();
 const errors=[],requests=[];page.on('pageerror',x=>errors.push(x.message));ctx.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 await page.goto(url);
 const initial=freshState();initial.notes.cellula='Appunto precedente';initial.read.piani='2026-10-20T12:00:00Z';initial.settings.theme='dark';
 const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),STORAGE_KEY);
 for(const exam of c.exams){
  await page.evaluate(({k,s})=>localStorage.setItem(k,JSON.stringify(s)),{k:STORAGE_KEY,s:initial});
  await page.goto(url+'#exam/'+exam.id);await page.reload();
  const button=page.getByRole('button',{name:'Autovalutazione · 30 domande',exact:true});await button.waitFor();
  if(exam.id==='scienze-psicopedagogiche')await page.screenshot({path:artifacts+'esame-mobile-dark.png'});
  await button.click();await page.locator('#answer-form').waitFor();
  const active=(await state()).active;assert.equal(active.items.length,30);assert.equal(new Set(active.items.map(i=>i.qid)).size,30);
  if(exam.id===c.exams[0].id){
   await page.goto(url+'#exam/'+exam.id);await page.getByRole('button',{name:'Autovalutazione · 30 domande',exact:true}).click();
   await page.getByRole('heading',{name:'Hai una sessione in corso.',exact:true}).waitFor();
   assert.equal((await state()).active.id,active.id);
   await page.getByRole('link',{name:'Riprendi',exact:true}).click();await page.locator('#answer-form').waitFor();
  }
  const allowed=new Set(selectDefinitions(c,e.questions,{exam:exam.id}).map(q=>q.id));assert.ok(active.items.every(i=>allowed.has(i.qid)));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const options=await page.locator('input[name=answer]').evaluateAll(xs=>xs.map(x=>x.value));
  await page.locator('input[name=answer]').first().check();
  await page.reload();await page.locator('#answer-form').waitFor();
  assert.deepEqual(await page.locator('input[name=answer]').evaluateAll(xs=>xs.map(x=>x.value)),options);
  assert.equal(await page.locator('input[name=answer]:checked').inputValue(),options[0]);
  assert.deepEqual((await state()).active.items.map(i=>[i.qid,i.seed]),active.items.map(i=>[i.qid,i.seed]));
  console.log('30 domande, opzioni e ripresa: '+exam.id);
 }
 // Finish a full assessment with six deliberate errors and verify the register.
 const before=await state(),firstIds=before.active.items.map(i=>i.qid);
 for(let i=0;i<30;i++){
  const current=(await state()).active,def=e.questions.find(q=>q.id===current.items[i].qid);
  const answer=i%5===0?def.options.find(o=>o.id!==def.answer).id:def.answer;
  await page.locator('input[name=answer][value="'+answer+'"]').check();
  await page.getByRole('button',{name:'Verifica la risposta'}).click();await page.locator('.feedback').waitFor();
  assert.ok((await page.locator('.feedback').textContent()).includes('Risposta corretta:'));
  if(i%5===0)assert.ok((await page.locator('.feedback').textContent()).includes(def.options.find(o=>o.id===answer).feedback));
  await page.getByRole('button',{name:i===29?'Guarda il risultato':'Prossimo esercizio'}).click();
 }
 await page.getByText('24 corrette su 30',{exact:true}).waitFor();
 const saved=validateState(await state());assert.equal(saved.active,null);assert.equal(saved.sessions.at(-1).total,30);assert.equal(saved.sessions.at(-1).attemptIds.length,30);
 assert.equal(saved.notes.cellula,initial.notes.cellula);assert.equal(saved.read.piani,initial.read.piani);
 assert.equal(saved.attempts.filter(a=>a.correct).length,24);
 await page.screenshot({path:artifacts+'risultato-mobile.png'});
 await page.goto(url+'#exam/inglese');await page.getByRole('button',{name:'Autovalutazione · 30 domande',exact:true}).click();await page.locator('#answer-form').waitFor();
 assert.notDeepEqual((await state()).active.items.map(i=>i.qid),firstIds);
 await page.selectOption('#appearance','light');await page.goto(url+'#lesson/pedagogia-liberta');await page.getByRole('heading',{name:'Autorità e libertà: modelli a confronto',exact:true}).waitFor();
 await page.screenshot({path:artifacts+'lezione-mobile-light.png',fullPage:true});
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('OK: 10 esami, prova completa 24/30, nuova estrazione, registro e progressi conservati, mobile, zero rete.');
}finally{await browser.close();}
