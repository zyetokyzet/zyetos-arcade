import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const out=path.resolve('playthrough-2d');
await mkdir(out,{recursive:true});
const profile=await mkdtemp(path.join(os.tmpdir(),'crownfront-record-'));
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'8181'},stdio:'ignore',windowsHide:true});
const edge=spawn(process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
  '--headless=new','--disable-gpu','--disable-webgl','--remote-debugging-port=9238',
  '--user-data-dir='+profile,'--window-size=1400,1000','about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws,frames=[],recording=false,seq=0;
try{
  let pages;
  for(let i=0;i<100;i++){try{pages=await(await fetch('http://127.0.0.1:9238/json/list')).json();break;}catch{}await sleep(150);}
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map(),errors=[];
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.method==='Page.screencastFrame'){
      if(recording){const n=seq++;frames.push({n,t:m.params.metadata.timestamp??Date.now()/1000});
        writeFile(path.join(out,`frame-${String(n).padStart(6,'0')}.jpg`),Buffer.from(m.params.data,'base64')).catch(e=>errors.push(String(e)));}
      send('Page.screencastFrameAck',{sessionId:m.params.sessionId}).catch(()=>{});
    }
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}
  };
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const wait=async expression=>{for(let i=0;i<300;i++){if(await evaluate(expression).catch(()=>false))return;await sleep(100);}throw Error('Timed out: '+expression);};
  const capture=async()=>{if(!recording)return;await sleep(100);
    const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:82,fromSurface:true});
    const n=seq++;frames.push({n,t:Date.now()/1000});
    await writeFile(path.join(out,`frame-${String(n).padStart(6,'0')}.jpg`),Buffer.from(shot.data,'base64'));
  };
  const click=async selector=>{if(!await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el||el.disabled)return false;if(!document.querySelector('.battle'))el.scrollIntoView({block:'center'});el.click();return true;})()`))throw Error('Cannot click '+selector);await capture();};
  await send('Runtime.enable');await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`const origSetTimeout=window.setTimeout;window.setTimeout=(fn,ms,...args)=>origSetTimeout(fn,ms===650?250:ms,...args);`});
  await send('Page.navigate',{url:'http://127.0.0.1:8181/'});
  await wait('!!document.querySelector("#toSquad")');
  recording=true;
  await capture();
  await sleep(1500);
  await click('[data-stat="might"][data-d="1"]');await click('[data-stat="vit"][data-d="1"]');
  await sleep(500);await click('#toSquad');
  await wait('!!document.querySelector("[data-toggle-piece]")');
  await click('#resetSquad');await sleep(250);
  for(const quota of [1,2,2,2,8]){
    for(let i=0;i<quota;i++){
      const type=await evaluate(`document.querySelector('[data-toggle-piece]:not(.selected):not(:disabled)')?.dataset.togglePiece`);
      if(!type)throw Error('No available squad choice');
      await click(`[data-toggle-piece="${type}"]`);await sleep(100);
    }
    await click('#nextCategory');await sleep(200);
  }
  await click('#start');await wait('!!document.querySelector("[data-view]")');
  if(await evaluate('!!document.querySelector(\'[data-view="2d"]\')'))await click('[data-view="2d"]');
  await evaluate('window.scrollTo(0,0)');await sleep(700);await capture();
  await evaluate(`(async()=>{window.testEngine=await import('/engine.js');window.testSave=await import('/match-save.js');})()`);
  let actions=0,last='',stalls=0;
  while(actions<5000){
    const status=await evaluate(`(()=>{const end=document.querySelector('.result');if(end)return {end:end.textContent};const raw=localStorage.getItem(testSave.MATCH_KEY);const s=testSave.decodeMatch(raw)?.game;if(!s)return {error:'No saved game'};
      if(s.draft?.side===0){const id=s.draft.offers[0];return {kind:'draft',id,finale:s.draft.finale,round:s.round};}
      if(s.turnSide!==0||s.draft)return {kind:'wait',round:s.round};
      if(!s.current){const u=testEngine.available(s,0).find(u=>!u.stun&&!u.poison)||testEngine.available(s,0)[0];return {kind:'select',id:u?.id};}
      const a=testEngine.chooseAI(s);return {kind:'act',a,round:s.round};})()`);
    if(status.end){console.log('RESULT',status.end,'actions',actions);break;}
    if(status.error)throw Error(status.error);
    const signature=JSON.stringify(status);stalls=signature===last?stalls+1:0;last=signature;if(stalls>200)throw Error('Stalled '+signature);
    if(status.kind==='wait'){await sleep(100);continue;}
    if(status.kind==='draft'){
      const id=await evaluate(`document.querySelector('[data-draft]:not(:disabled)')?.dataset.draft`);
      if(!id)throw Error('No draft option');
      for(let i=0;i<(status.finale?2:3);i++){
        const next=await evaluate(`(()=>{const d=testSave.decodeMatch(localStorage.getItem(testSave.MATCH_KEY)).game.draft;return d.offers.find(id=>!d.selected.includes(id));})()`);
        if(!next)break;await click(`[data-draft="${next}"]`);
      }
      if(!await evaluate(`!document.querySelector('[data-confirm-draft]')?.disabled`)){
        console.log('Draft selection failed',status,await evaluate(`({buttons:[...document.querySelectorAll('[data-draft]')].map(b=>[b.dataset.draft,b.disabled,b.className]),saved:JSON.parse(localStorage.getItem('crownfront.activeMatch.v1')).game.draft})`));
        throw Error('Draft confirmation unavailable');
      }
      await click('[data-confirm-draft]');
    }else if(status.kind==='select'){
      await click(`.unit-row[data-select-unit="${status.id}"]:not(:disabled)`);
    }else{
      const a=status.a;if(!a)throw Error('No action');
      if(a.mode==='guard'||a.mode==='stance')await click(`[data-do="${a.mode}"]`);
      else{
        await click(`[data-mode="${a.mode}"]`);
        if(a.mode==='move')await click(`.square[data-x="${a.x}"][data-y="${a.y}"]`);
        else {
          const loc=await evaluate(`(()=>{const s=testSave.decodeMatch(localStorage.getItem(testSave.MATCH_KEY)).game;const u=s.units.find(u=>u.id===${JSON.stringify(a.id)});return u&&{x:u.x,y:u.y,side:u.side};})()`);
          if(a.mode==='skill'&&loc.side===0)await click(`[data-skill-target="${a.id}"]`);
          else await click(`.square[data-x="${loc.x}"][data-y="${loc.y}"]`);
        }
      }
    }
    actions++;await sleep(100);
    if(actions%50===0)console.log('Progress',actions,status.round??'draft');
  }
  await sleep(1000);await capture();recording=false;
  await writeFile(path.join(out,'frames.json'),JSON.stringify({frames,errors,actions}));
  console.log('Recorded frames',frames.length,'errors',errors.length,'directory',out);
  if(errors.length)console.log(errors.slice(0,8));
}finally{ws?.close();edge.kill();server.kill();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});}
