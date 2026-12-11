import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beginTask, checkpointTask, handoffTask, listTasks, releaseTask, takeoverTask } from '../src/task-ledger.mjs';

async function fixture(fn){const root=await mkdtemp(join(tmpdir(),'bbs-ledger-'));try{await fn(root);}finally{await rm(root,{recursive:true,force:true});}}
test('overlapping active reservations are rejected',()=>fixture(async root=>{
 await beginTask(root,{objective:'Edit timer',sessionId:'agent-a',paths:['src/timer']});
 await assert.rejects(beginTask(root,{objective:'Edit child',sessionId:'agent-b',paths:['src/timer/engine.mjs']}),/Reservation conflict/);
}));
test('handoff, takeover and checkpoint preserve both owners in event history',()=>fixture(async root=>{
 const created=await beginTask(root,{objective:'Fix timer',sessionId:'agent-a',paths:['src/timer.mjs']});
 await checkpointTask(root,{id:created.id,sessionId:'agent-a',text:'Reproduced on isolated fixture'});
 await assert.rejects(takeoverTask(root,{id:created.id,sessionId:'agent-b',requestRef:'User-directed continuation'}),/requires an explicit recorded handoff/);
 await handoffTask(root,{id:created.id,sessionId:'agent-a',reason:'Session is ending; baseline is recorded'});
 const taken=await takeoverTask(root,{id:created.id,sessionId:'agent-b',requestRef:'User-directed continuation from chat 123456789'});
 assert.equal(taken.owner.sessionId,'agent-b');
 assert.deepEqual(taken.events.slice(-2).map(e=>e.type),['handoff_requested','taken_over']);
 const list=await listTasks(root);assert.equal(list[0].id,created.id);
 await releaseTask(root,{id:created.id,sessionId:'agent-b',state:'completed',evidence:'Change reviewed and committed'});
 assert.equal((await listTasks(root)).length,0);
}));
test('unauthorized owner cannot hand off another session task',()=>fixture(async root=>{
 const t=await beginTask(root,{objective:'Keep source safe',sessionId:'owner',paths:['src/safe.mjs']});
 await assert.rejects(handoffTask(root,{id:t.id,sessionId:'other',reason:'take this'}),/current owner session/);
}));
