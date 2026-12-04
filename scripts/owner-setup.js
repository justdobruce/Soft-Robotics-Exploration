import { firebaseSetup } from './firebase/config.js';

const status = document.querySelector('#status');
const login = document.querySelector('#login');
const logout = document.querySelector('#logout');
const identity = document.querySelector('#identity');
const uid = document.querySelector('#uid');

async function enroll() {
  if (firebaseSetup.enabled || location.origin !== firebaseSetup.siteOrigin) {
    status.textContent = '등록이 중지되었거나 Firebase 전용 주소에서 열어야 합니다.';
    return;
  }

  const sdk = 'https://www.gstatic.com/firebasejs/11.10.0/';
  const [appSDK, authSDK] = await Promise.all([
    import(sdk + 'firebase-app.js'),
    import(sdk + 'firebase-auth.js'),
  ]);
  const auth = authSDK.getAuth(appSDK.initializeApp(firebaseSetup.options, 'sre-owner-enrollment'));
  const provider = new authSDK.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  await authSDK.setPersistence(auth, authSDK.browserSessionPersistence);
  authSDK.onAuthStateChanged(auth, (user) => {
    const verified = user?.emailVerified && user.providerData.some(({providerId}) => providerId === 'google.com');
    uid.value = verified ? user.uid : '';
    identity.hidden = !verified;
    login.hidden = Boolean(user);
    login.disabled = false;
    logout.hidden = !user;
    status.textContent = verified
      ? '사용자 ID를 복사해 전달한 뒤 로그아웃하세요. 이 ID로 학습 기록 접근 권한을 지정합니다.'
      : user ? '확인된 Google 계정으로 로그인해 주세요.' : 'Google 로그인 버튼을 눌러 시작하세요.';
  });
  login.addEventListener('click', async () => {
    login.disabled = true;
    try {
      await authSDK.signInWithPopup(auth, provider);
    } catch (error) {
      if (error.code === 'auth/popup-blocked') {
        await authSDK.signInWithRedirect(auth, provider).catch(reportError);
      } else {
        reportError(error);
      }
    } finally {
      login.disabled = false;
    }
  });
  logout.addEventListener('click', () => authSDK.signOut(auth).catch(reportError));
  await authSDK.getRedirectResult(auth);
}

function reportError(error) {
  status.textContent = 'Google 로그인 상태를 확인해 주세요. ' + (error.code ?? '');
}

enroll().catch(reportError);
