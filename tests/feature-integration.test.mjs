import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { exportReviewedPatch, integrateReviewedPatch } from '../src/feature-capsules.mjs';
function git(root,args){return execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true}).trim();}
test('only reviewed patch hunks are staged for integration',async()=>{
 const root=await mkdtemp(join(tmpdir(),'bbs-feature-')),nl=String.fromCharCode(10);
 try{
  git(root,['init','--initial-branch=main']);
  const baseLines=Array.from({length:20},(_,i)=>'line-'+i+' original');
  await writeFile(join(root,'sample.txt'),baseLines.join(nl)+nl);
  git(root,['add','sample.txt']);
  git(root,['-c','user.name=BBS Test','-c','user.email=bbs-test@example.invalid','commit','-m','base']);
  const base=git(root,['rev-parse','HEAD']),changed=[...baseLines];changed[2]='line-2 FEATURE_ONE';changed[16]='line-16 FEATURE_TWO';
  await writeFile(join(root,'sample.txt'),changed.join(nl)+nl);
  git(root,['add','sample.txt']);
  git(root,['-c','user.name=BBS Test','-c','user.email=bbs-test@example.invalid','commit','-m','candidate']);
  const head=git(root,['rev-parse','HEAD']);
  const capsule={featureId:'two-hunks',title:'Two isolated edits',baseCommit:base,headCommit:head,paths:['sample.txt']},patchPath=join(root,'selected.patch');
  await exportReviewedPatch(root,capsule,patchPath);
  const patch=await readFile(patchPath,'utf8'),marker=nl+'@@ ',first=patch.indexOf(marker),second=patch.indexOf(marker,first+marker.length);
  assert.notEqual(second,-1,'fixture must contain two separate hunks');
  await writeFile(patchPath,patch.slice(0,second)+nl);
  git(root,['checkout','--detach',base]);
  await integrateReviewedPatch(root,patchPath);
  const staged=git(root,['diff','--cached','--','sample.txt']);
  assert.match(staged,/FEATURE_ONE/);assert.doesNotMatch(staged,/FEATURE_TWO/);
  assert.match(await readFile(join(root,'sample.txt'),'utf8'),/line-16 original/,'integration stages the selected hunk and leaves working files untouched');
 }finally{await rm(root,{recursive:true,force:true});}
});
