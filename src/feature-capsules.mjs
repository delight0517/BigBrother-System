import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const ID = /^[a-z0-9][a-z0-9._-]{1,63}$/;
function required(value, name) { if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' is required'); return value.trim(); }
export function validateFeature(input) {
  const featureId = required(input.featureId, 'featureId').toLowerCase();
  if (!ID.test(featureId)) throw new TypeError('featureId must be a short stable slug');
  const paths = [...new Set((input.paths ?? []).map(p => required(p, 'path')))];
  if (!paths.length) throw new TypeError('at least one changed path is required');
  if (paths.some(p => p.startsWith('/') || /^[a-z]:[\\/]/i.test(p) || p.split(/[\\/]/).includes('..'))) throw new TypeError('paths must be safe and workspace-relative');
  return { schema:'bbs.feature-capsule', schemaVersion:1, capsuleId:'fc-'+randomUUID(), featureId,
    title:required(input.title,'title'), objective:required(input.objective,'objective'),
    taskId:required(input.taskId,'taskId'), ownerSession:required(input.ownerSession,'ownerSession'),
    baseCommit:required(input.baseCommit,'baseCommit'), headCommit:required(input.headCommit,'headCommit'), paths };
}
async function git(root,args) { const {stdout}=await run('git',args,{cwd:root,maxBuffer:16*1024*1024,windowsHide:true}); return stdout; }
export async function compareFeature(root,capsule) {
  const stat=await git(root,['diff','--stat',capsule.baseCommit,capsule.headCommit,'--',...capsule.paths]);
  const patch=await git(root,['diff','--no-ext-diff','--unified=3',capsule.baseCommit,capsule.headCommit,'--',...capsule.paths]);
  return {capsule,stat:stat.trim(),patch};
}
export async function exportReviewedPatch(root,capsule,outputPath) {
  const {writeFile}=await import('node:fs/promises'); const {patch}=await compareFeature(root,capsule);
  if(!patch) throw new Error('Capsule contains no changes between its recorded commits');
  await writeFile(outputPath,patch,{flag:'wx',encoding:'utf8'}); return outputPath;
}
export async function integrateReviewedPatch(root,patchPath) {
  await run('git',['apply','--cached','--3way',patchPath],{cwd:root,windowsHide:true});
  return (await git(root,['diff','--cached','--stat'])).trim();
}
export async function currentHead(root) { return (await git(root,['rev-parse','HEAD'])).trim(); }
