#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { compareFeature, currentHead, exportReviewedPatch, integrateReviewedPatch, validateFeature } from './feature-capsules.mjs';
function options(args) { const out={}; for(let i=0;i<args.length;i++){ if(!args[i].startsWith('--')) throw new Error('Unexpected argument: '+args[i]); const key=args[i].slice(2); if(key==='path') (out.paths??=[]).push(args[++i]); else out[key]=args[++i]; } return out; }
function usage(){ console.log(`BBS feature capsules
  bbs head [--root DIR]
  bbs create --root DIR --out capsule.json --feature ID --title TEXT --objective TEXT --task ID --session ID --base SHA --head SHA --path FILE [--path FILE ...]
  bbs compare --root DIR --capsule capsule.json
  bbs export --root DIR --capsule capsule.json --out reviewed.patch
  bbs integrate --root DIR --patch reviewed.patch

Review/edit exported patches to select wanted hunks. Integration stages the reviewed patch;
inspect git diff --cached before committing.`); }
try {
 const [command,...rest]=process.argv.slice(2); if(!command||command==='help'||command==='--help'){usage();process.exit(0);}
 const o=options(rest),root=resolve(o.root??process.cwd());
 if(command==='head') console.log(await currentHead(root));
 else if(command==='create'){const c=validateFeature({featureId:o.feature,title:o.title,objective:o.objective,taskId:o.task,ownerSession:o.session,baseCommit:o.base,headCommit:o.head,paths:o.paths});await writeFile(resolve(o.out),JSON.stringify(c,null,2)+'\n',{flag:'wx'});console.log(c.capsuleId);}
 else if(command==='compare'){const r=await compareFeature(root,JSON.parse(await readFile(resolve(o.capsule),'utf8')));console.log(r.capsule.featureId+': '+r.capsule.title);console.log(r.stat||'(no changes)');console.log(r.patch);}
 else if(command==='export') console.log(await exportReviewedPatch(root,JSON.parse(await readFile(resolve(o.capsule),'utf8')),resolve(o.out)));
 else if(command==='integrate') console.log(await integrateReviewedPatch(root,resolve(o.patch)));
 else throw new Error('Unknown command: '+command);
} catch(error){console.error('bbs: '+error.message);process.exitCode=1;}
