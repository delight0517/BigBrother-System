import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFeature } from '../src/feature-capsules.mjs';
const valid={featureId:'timer-auto-start',title:'Automatic timer start',objective:'Start after checks pass',taskId:'bb-task',ownerSession:'session-123',baseCommit:'a'.repeat(40),headCommit:'b'.repeat(40),paths:['src/timer.mjs']};
test('capsule retains feature identity and exact paths',()=>{const c=validateFeature(valid);assert.equal(c.featureId,'timer-auto-start');assert.deepEqual(c.paths,['src/timer.mjs']);assert.equal(c.schema,'bbs.feature-capsule');});
test('capsule rejects paths outside workspace',()=>assert.throws(()=>validateFeature({...valid,paths:['../secrets']}),/safe and workspace-relative/));
test('capsule requires feature purpose',()=>assert.throws(()=>validateFeature({...valid,objective:''}),/objective is required/));
