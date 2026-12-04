import test from 'node:test';
import assert from 'node:assert/strict';
import { activeSeconds, dayKey, dayStart, namespace, nextActivity, RecordStore, stateFor } from '../app/records.js';
import { lessons, experiments } from '../projects/01-kinematics/content.js';
import { exercises } from '../projects/01-kinematics/exercises.js';

test('overlap and Seoul midnight are calculated by interval union', () => {
  const boundary = dayStart('2026-02-02');
  const events = [
    {type:'time',data:{start:boundary-30000,end:boundary+30000}},
    {type:'time',data:{start:boundary-20000,end:boundary+40000}},
  ];
  assert.equal(dayKey(boundary-1),'2026-02-01');
  assert.equal(dayKey(boundary),'2026-02-02');
  assert.equal(activeSeconds(events),70);
  assert.equal(activeSeconds(events,dayStart('2026-02-01'),boundary),30);
  assert.equal(activeSeconds(events,boundary),40);
});

test('import is versioned, validated, idempotent, and keeps conflicting code', () => {
  const store = new RecordStore();
  const original = store.add('code',{exercise:'fk-code',source:'x=1',parent:null});
  const alternative = {...original,id:crypto.randomUUID(),data:{...original.data,source:'x=2',parent:original.id}};
  const backup = {schema:namespace,version:1,events:[original,alternative]};
  assert.equal(store.import(backup),1);
  assert.equal(store.import(backup),0);
  assert.equal(store.events.get(original.id).data.source,'x=1');
  assert.equal(store.events.get(alternative.id).data.source,'x=2');
  assert.throws(() => store.import({...backup,events:[{...alternative,data:{}}]}));
  assert.throws(() => store.import({...backup,version:2}));
});

test('all individual requirements matter and last unfinished activity resumes', () => {
  const store = new RecordStore();
  const attempts = (exercise) => {
    const total = exercise.id === 'fk-code' ? 4 : 9;
    return {exercise:exercise.id,mode:'test',outcome:'done', revision:null,passed:total,total};
  };
  assert.equal(stateFor(store.all).total,13);
  assert.equal(nextActivity(store.all),'#learning/theory/dof');
  store.add('visit',{route:'#learning/coding/fk-code'});
  assert.equal(nextActivity(store.all),'#learning/coding/fk-code');
  for (const lesson of lessons) store.add('lesson',{lesson:lesson.id});
  for (const experiment of experiments) store.add('experiment',{experiment:experiment.id,samples:2});
  for (const exercise of exercises.slice(0,-1)) store.add('attempt',attempts(exercise));
  store.add('quiz',{score:60});
  assert.equal(stateFor(store.all).units,11);
  store.add('quiz',{score:80});
  assert.equal(stateFor(store.all).isComplete,false);
  store.add('attempt',attempts(exercises.at(-1)));
  assert.equal(stateFor(store.all).percent,100);
  assert.equal(nextActivity(store.all),'#roadmap');
});
