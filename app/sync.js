import { firebaseSetup } from '../firebase/config.js';
import { sharedOrigin, validEvent } from './records.js';

const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
const canonical = (object) => JSON.stringify(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const stateTitles = {
  local:'로컬 모드', shared:'세션 모드', login:'로그인 필요', saving:'동기화 중', synced:'동기화됨',
  error:'동기화 오류', offline:'오프라인', denied:'허용되지 않은 계정',
};

export class Sync extends EventTarget {
  state = sharedOrigin ? 'shared' : 'local';
  user = null;
  timer = null;
  unsub = null;
  known = new Set();
  epoch = 0;
  retryDelay = 4000;
  detail = '';

  constructor(store, setup = firebaseSetup) {
    super();
    this.store = store;
    this.setup = setup;
    this.enabled = setup.enabled && !sharedOrigin && globalThis.location?.origin === setup.siteOrigin
      && globalThis.location?.protocol === 'https:' && Boolean(setup.options?.projectId && setup.allowedUid);
    store.addEventListener('change', () => this.schedule());
    globalThis.addEventListener?.('offline', () => this.set('offline'));
    globalThis.addEventListener?.('online', () => {
      if (this.user) this.schedule(0);
      else this.set(this.enabled ? 'login' : sharedOrigin ? 'shared' : 'local');
    });
  }

  get label() {
    return stateTitles[this.state];
  }

  set(state, detail = '') {
    if (this.state === state && this.detail === detail) return;
    this.state = state;
    this.detail = detail;
    this.dispatchEvent(new Event('change'));
  }

  async init() {
    if (!navigator.onLine) this.set('offline');
    if (!this.enabled || this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      const [appSDK, authSDK, dbSDK] = await Promise.all([
        import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js'),
      ]);
      const app = appSDK.initializeApp(this.setup.options, 'soft-robotics-exploration');
      this.auth = authSDK.getAuth(app);
      this.authSDK = authSDK;
      this.db = dbSDK.getFirestore(app);
      this.dbSDK = dbSDK;
      await authSDK.setPersistence(this.auth, authSDK.browserLocalPersistence);
      authSDK.onAuthStateChanged(this.auth, (user) => this.accountChanged(user));
    })().catch((error) => {
      this.initPromise = null;
      this.set(navigator.onLine ? 'error' : 'offline', error.code ?? 'Firebase 초기화 실패');
    });
    return this.initPromise;
  }

  async login() {
    if (!this.enabled) return;
    await this.init();
    if (!this.auth) return;
    const provider = new this.authSDK.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    try {
      await this.authSDK.signInWithPopup(this.auth, provider);
    } catch (error) {
      if (error.code === 'auth/popup-blocked') {
        try { await this.authSDK.signInWithRedirect(this.auth, provider); }
        catch (redirectError) { this.set('error', redirectError.code ?? 'Google 로그인 실패'); }
      } else this.set('error', error.code ?? 'Google 로그인 실패');
    }
  }

  async logout() {
    if (this.auth) await this.authSDK.signOut(this.auth);
  }

  async accountChanged(user) {
    const connection = ++this.epoch;
    this.unsub?.();
    clearTimeout(this.timer);
    this.user = null;
    this.session = null;
    this.remote = null;
    this.received = false;
    this.known.clear();
    if (!user || !user.emailVerified || user.uid !== this.setup.allowedUid) {
      if (this.enabled) this.store.lock();
      if (user) {
        await this.logout();
        this.set('denied');
      } else this.set('login');
      return;
    }
    this.user = user;
    if (this.enabled) await this.store.load();
    if (connection !== this.epoch) return;
    this.session = {connection, uid:user.uid};
    this.retryDelay = 4000;
    await this.subscribe(connection);
  }

  async subscribe(connection) {
    const s = this.dbSDK;
    const auth = this.user;
    if (!auth || connection !== this.epoch) return;
    const uid = auth.uid;
    this.set(navigator.onLine ? 'saving' : 'offline');
    const key = 'sync:' + this.setup.options.projectId + ':' + uid;
    this.remote = s.collection(this.db, 'profiles', uid, 'events');
    try {
      const cached = await this.store.getMeta(key);
      if (connection !== this.epoch) return;
      this.known = new Set(cached?.ids ?? []);
      let latest = cached?.timestamp;
      const makeQuery = () => latest
        ? s.query(this.remote, s.orderBy('receivedAt'), s.startAt(new s.Timestamp(latest.seconds, latest.nanoseconds)))
        : s.query(this.remote, s.orderBy('receivedAt'));
      const consume = async (snapshot, initial = false) => {
        if (connection !== this.epoch || snapshot.metadata.fromCache) return;
        const incoming = [];
        const documents = initial ? snapshot.docs : snapshot.docChanges({includeMetadataChanges:true}).map(({doc}) => doc);
        this.received = true;
        for (const doc of documents) {
          if (doc.metadata.hasPendingWrites) continue;
          const {event,receivedAt} = doc.data();
          if (!validEvent(event) || doc.id !== event.id || !receivedAt) continue;
          this.known.add(event.id);
          incoming.push(event);
          if (!latest || receivedAt.seconds > latest.seconds
            || (receivedAt.seconds === latest.seconds && receivedAt.nanoseconds > latest.nanoseconds)) {
            latest = {seconds:receivedAt.seconds,nanoseconds:receivedAt.nanoseconds};
          }
        }
        if (!incoming.length) { this.schedule(800); return; }
        this.store.merge(incoming);
        await this.store.writes;
        if (this.store.failure) { this.set('error', this.store.failure); return; }
        if (connection !== this.epoch) return;
        await this.store.setMeta(key, {ids:[...this.known], timestamp:latest});
        if (connection === this.epoch) this.schedule(800);
      };
      if (navigator.onLine) await consume(await s.getDocsFromServer(makeQuery()),true);
      const watch = () => {
        if (connection !== this.epoch) return;
        this.unsub?.();
        this.unsub = s.onSnapshot(makeQuery(), {includeMetadataChanges:true},
          (snapshot) => consume(snapshot).catch((error) => this.set('error', error.code ?? '기록 저장 실패')),
          (error) => {
            this.set(navigator.onLine ? 'error' : 'offline', error.code);
            setTimeout(watch, 30000);
          });
      };
      watch();
      this.schedule();
    } catch (error) {
      this.set(navigator.onLine ? 'error' : 'offline', error.code ?? '동기화 메타데이터 오류');
      setTimeout(() => this.subscribe(connection), 30000);
    }
  }

  schedule(delay = 3500) {
    clearTimeout(this.timer);
    if (!this.user) return;
    if (!navigator.onLine) return this.set('offline');
    this.timer = setTimeout(() => this.flush(), delay);
  }

  async flush() {
    const session = this.session;
    if (!this.user || !navigator.onLine || !this.remote || !this.received || this.writing) return;
    const s = this.dbSDK;
    const remote = this.remote;
    const pending = this.store.all.filter(({id}) => !this.known.has(id)).slice(0,80);
    if (!pending.length) return this.set('synced');
    this.writing = true;
    this.set('saving');
    let failed = false;
    try {
      // Rules make IDs immutable. A retry after an ambiguous commit might encounter an existing ID.
      const batch = s.writeBatch(this.db);
      for (const event of pending) batch.set(s.doc(remote,event.id), {event,receivedAt:s.serverTimestamp()});
      try {
        await batch.commit();
      } catch (error) {
        if (error.code !== 'permission-denied') throw error;
        const existing = await Promise.all(pending.map(({id}) => s.getDocFromServer(s.doc(remote,id))));
        if (session !== this.session || !this.user) return;
        let duplicates = 0;
        for (const doc of existing) {
          const event = doc.data()?.event;
          if (!event || !validEvent(event) || doc.id !== event.id) continue;
          const local = pending.find((candidate) => candidate.id === doc.id);
          if (canonical(local.data) !== canonical(event.data) || local.type !== event.type || local.at !== event.at) {
            throw new Error('같은 ID에 다른 내용을 가진 기록이 있어 동기화를 멈췄습니다. 로컬 백업을 유지합니다.');
          }
          this.known.add(doc.id);
          duplicates++;
        }
        if (!duplicates) throw error;
        this.retryDelay = 4000;
        return;
      }
      if (session === this.session && this.user) for (const {id} of pending) this.known.add(id);
      this.retryDelay = 4000;
    } catch (error) {
      failed = true;
      this.set(navigator.onLine ? 'error' : 'offline', error.code ?? error.message);
      this.retryDelay = Math.min(300000, this.retryDelay * 2);
    } finally {
      this.writing = false;
      this.schedule(failed ? this.retryDelay : 750);
    }
  }
}
