#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { homedir } from 'node:os';
import { compareFeature, currentHead, exportReviewedPatch, integrateReviewedPatch, validateFeature } from './feature-capsules.mjs';
import { beginTask, checkpointTask, handoffTask, listTasks, releaseTask, takeoverTask } from './task-ledger.mjs';
function options(args) {
  const out={};
  for(let i=0;i<args.length;i++){
    if(!args[i].startsWith('--')) throw new Error('Unexpected argument: '+args[i]);
    const key=args[i].slice(2);
    if(key==='path') (out.paths??=[]).push(args[++i]);
    else if(key==='include-closed') out.includeClosed=true;
    else out[key]=args[++i];
  }
  return out;
}
function usage(){ console.log(`BBS - task ownership and feature capsules
  bbs head [--root DIR]
  bbs create --root DIR --out FILE --feature ID --title TEXT --objective TEXT --task ID --session ID --base SHA --head SHA --path FILE [...]
  bbs compare --root DIR --capsule FILE
  bbs export --root DIR --capsule FILE --out PATCH
  bbs integrate --root DIR --patch PATCH
  bbs task begin --objective TEXT --session ID --path FILE [...]
  bbs task list [--include-closed]
  bbs task checkpoint --id ID --session ID --text TEXT
  bbs task handoff --id ID --session ID --reason TEXT
  bbs task takeover --id ID --session ID --request-ref TEXT
  bbs task release --id ID --session ID --state completed|blocked|cancelled --evidence TEXT
Review exported patches and edit wanted hunks before integrating. Takeover requires the current owner to record handoff first.`); }
const ledger = process.env.BBS_HOME || (process.platform==='win32' ? join(process.env.LOCALAPPDATA||homedir(),'BigBrotherSystem','data') : join(homedir(),'.local','share','bbs'));
try {
 const [command,...rest]=process.argv.slice(2);
 if(!command||command==='help'||command==='--help'){usage();process.exit(0);}
 if(command==='task'){
  const [operation,...args]=rest,o=options(args);
  let result;
  if(operation==='begin') result=await beginTask(ledger,{objective:o.objective,sessionId:o.session,paths:o.paths??[]});
  else if(operation==='list') result=await listTasks(ledger,{includeClosed:o.includeClosed});
  else if(operation==='checkpoint') result=await checkpointTask(ledger,{id:o.id,sessionId:o.session,text:o.text});
  else if(operation==='handoff') result=await handoffTask(ledger,{id:o.id,sessionId:o.session,reason:o.reason});
  else if(operation==='takeover') result=await takeoverTask(ledger,{id:o.id,sessionId:o.session,requestRef:o['request-ref']});
  else if(operation==='release') result=await releaseTask(ledger,{id:o.id,sessionId:o.session,state:o.state,evidence:o.evidence});
  else throw new Error('Unknown task operation: '+operation);
  console.log(JSON.stringify(result,null,2));process.exit(0);
 }
 const o=options(rest),root=resolve(o.root??process.cwd());
 if(command==='head') console.log(await currentHead(root));
 else if(command==='create'){const c=validateFeature({featureId:o.feature,title:o.title,objective:o.objective,taskId:o.task,ownerSession:o.session,baseCommit:o.base,headCommit:o.head,paths:o.paths});await writeFile(resolve(o.out),JSON.stringify(c,null,2)+'\\n',{flag:'wx'});console.log(c.capsuleId);}
 else if(command==='compare'){const r=await compareFeature(root,JSON.parse(await readFile(resolve(o.capsule),'utf8')));console.log(r.capsule.featureId+': '+r.capsule.title);console.log(r.stat||'(no changes)');console.log(r.patch);}
 else if(command==='export') console.log(await exportReviewedPatch(root,JSON.parse(await readFile(resolve(o.capsule),'utf8')),resolve(o.out)));
 else if(command==='integrate') console.log(await integrateReviewedPatch(root,resolve(o.patch)));
 else throw new Error('Unknown command: '+command);
} catch(error){console.error('bbs: '+error.message);process.exitCode=1;}
