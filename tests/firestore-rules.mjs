import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Sync } from '../app/sync.js';
import { RecordStore } from '../app/records.js';

// Resolve optional, pinned test-only dependencies from an isolated install.
const require = createRequire(process.env.SRE_FIREBASE_TEST_PACKAGE);
const { assertFails, assertSucceeds, initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const dbSDK = require('firebase/firestore');
const { collection, doc, setDoc, getDoc, getDocs, deleteDoc, serverTimestamp } = dbSDK;
Object.defineProperty(globalThis.navigator,'onLine',{value:true,configurable:true});
const projectId = 'demo-soft-robotics';
const production = readFileSync(new URL('../firebase/firestore.rules',import.meta.url),'utf8');
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8787').split(':');

const environment = await initializeTestEnvironment({
  projectId, firestore:{host,port:Number(port),rules:production.replace('REPLACE_WITH_AUTHORIZED_GOOGLE_UID','approved-owner')},
});
const payload = (id) => ({
  receivedAt:serverTimestamp(),
  event:{id,v:1,project:'p01',at:Date.now(),type:'note',data:{text:'실험 기록'}},
});
const google = {email_verified:true,firebase:{sign_in_provider:'google.com'}};
try {
  await environment.clearFirestore();
  const ownerDesktop = environment.authenticatedContext('approved-owner',google).firestore();
  const ownerPhone = environment.authenticatedContext('approved-owner',google).firestore();
  const outsider = environment.authenticatedContext('other-user',google).firestore();
  const unverified = environment.authenticatedContext('approved-owner',{...google,email_verified:false}).firestore();
  const anonymous = environment.unauthenticatedContext().firestore();
  const key = 'test-record-000001';
  const ref = (db, uid = 'approved-owner') => doc(db,'profiles',uid,'events',key);

  await assertSucceeds(setDoc(ref(ownerDesktop),payload(key)));
  const remote = await assertSucceeds(getDoc(ref(ownerPhone)));
  assert.equal(remote.data().event.data.text,'실험 기록');
  await assertSucceeds(getDocs(collection(ownerPhone,'profiles','approved-owner','events')));
  for (const session of [outsider,unverified,anonymous]) {
    await assertFails(getDoc(ref(session)));
    await assertFails(getDocs(collection(session,'profiles','approved-owner','events')));
    await assertFails(setDoc(ref(session),payload(key)));
  }
  await assertFails(setDoc(ref(outsider,'other-user'),payload(key)));
  await assertFails(setDoc(ref(ownerPhone),payload(key)));
  await assertFails(deleteDoc(ref(ownerPhone)));
  const invalid = 'test-record-000002';
  await assertFails(setDoc(doc(ownerDesktop,'profiles','approved-owner','events',invalid),payload(key)));
  console.log('Rules emulator: 2 authorized contexts, anonymous/outsider/unverified denial, immutable IDs and malformed records verified.');

  const start = async (db) => {
    const records = new RecordStore();
    const sync = new Sync(records,{allowedUid:'approved-owner',options:{projectId}});
    sync.db = db;
    sync.dbSDK = dbSDK;
    await sync.accountChanged({uid:'approved-owner',emailVerified:true});
    return {records,sync};
  };
  const until = async (condition) => {
    const deadline = Date.now() + 18000;
    while (!condition()) {
      if (Date.now() > deadline) throw new Error('Emulator synchronization timed out');
      await new Promise((resolve) => setTimeout(resolve,130));
    }
  };
  const desktop = await start(ownerDesktop);
  const mobile = await start(ownerPhone);
  try {
    await until(() => desktop.records.events.has(key) && mobile.records.events.has(key)).catch((error) => {
      const diagnostic = [desktop,mobile].map(({sync,records}) => ({state:sync.state,detail:sync.detail,
        known:[...sync.known],records:records.all.length,user:Boolean(sync.user),received:sync.received}));
      throw new Error(error.message + ' ' + JSON.stringify(diagnostic));
    });
    const base = desktop.records.add('code',{exercise:'fk-code',source:'x = 1',parent:null});
    await until(() => mobile.records.events.has(base.id));
    // Save edits independently, then let both observers converge by ID.
    await dbSDK.disableNetwork(ownerDesktop);
    const left = desktop.records.add('code',{exercise:'fk-code',source:'x = 2',parent:base.id});
    const right = mobile.records.add('code',{exercise:'fk-code',source:'x = 3',parent:base.id});
    await until(() => mobile.sync.known.has(right.id));
    assert.equal(desktop.records.events.has(right.id),false);
    await dbSDK.enableNetwork(ownerDesktop);
    await until(() => desktop.records.events.has(right.id) && mobile.records.events.has(left.id));
    assert.equal(desktop.records.events.get(left.id).data.source,'x = 2');
    assert.equal(mobile.records.events.get(right.id).data.source,'x = 3');
    console.log('Sync emulator: independent owner sessions restored records and merged two offline/conflicting revisions.');
  } finally {
    for (const {sync} of [desktop,mobile]) {
      sync.unsub?.();
      for (const timer of [sync.timer]) clearTimeout(timer);
      sync.user = null;
      sync.epoch++;
    }
  }
} finally {
  await environment.cleanup();
}
