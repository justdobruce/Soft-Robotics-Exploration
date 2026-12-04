import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Resolve optional, pinned test-only dependencies from an isolated install.
const require = createRequire(process.env.SRE_FIREBASE_TEST_PACKAGE);
const { assertFails, assertSucceeds, initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { collection, doc, setDoc, getDoc, getDocs, deleteDoc, serverTimestamp } = require('firebase/firestore');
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
} finally {
  await environment.cleanup();
}
