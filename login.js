// 함께하기 로그인: 시리즈 공통 로그인 창(series-login.js, series-kit 원본의 사본 — 직접 고치지 말 것)을 붙인다.
import { SERVER } from './where.js?v=225';
const SDK = 'https://www.gstatic.com/firebasejs/12.16.0/';
const CONFIG = { apiKey: 'AIzaSyAZcjQPHphENs-Bb7IfdL2qTtOMhJrRP54', authDomain: 'soop-stock-market.firebaseapp.com', databaseURL: 'https://soop-stock-market-default-rtdb.firebaseio.com', projectId: 'soop-stock-market', appId: '1:997788925900:web:cdddfe20075aa199a3a769' };
let kit = null;
/** 이 브라우저에 시리즈 로그인이 남아 있는가: { uid, anon } 또는 null. 로그인 부품을 받지 않고 저장소만 들여다본다(없는 저장소를 새로 만들지 않는다) */
export async function session() {
  const key = `firebase:authUser:${CONFIG.apiKey}:[DEFAULT]`, of = (v) => (v?.uid ? { uid: v.uid, anon: !!v.isAnonymous } : null), DB = 'firebaseLocalStorageDb', STORE = 'firebaseLocalStorage';
  const look = async () => { if (!(await indexedDB.databases()).some((d) => d.name === DB)) return null; return new Promise((ok) => { const r = indexedDB.open(DB); r.onerror = () => ok(null); r.onsuccess = () => { const db = r.result, end = (v) => { db.close(); ok(v); }; if (!db.objectStoreNames.contains(STORE)) { end(null); return; } const q = db.transaction(STORE).objectStore(STORE).get(key); q.onsuccess = () => end(of(q.result?.value)); q.onerror = () => end(null); }; }); };
  const found = await Promise.race([look().catch(() => null), new Promise((ok) => setTimeout(ok, 2000, null))]); if (found) return found; try { return of(JSON.parse(localStorage.getItem(key) || 'null')); } catch (_) { return null; }
}
/** 서버가 시험 계정을 받는가(이 Mac의 --test-login 서버만) */
export const testServer = () => fetch(`${SERVER}/config.json`, { cache: 'no-store' }).then((r) => r.json()).then((c) => c.test === true).catch(() => false);
/** 로그인 창을 준비한다. 화면을 누른 뒤 팝업이 막히지 않게 미리 불러 둔다 */
export function prepare() {
  return kit ||= (async () => {
    const [{ initializeApp }, A, { getFunctions, httpsCallable }, { createSeriesLogin }] = await Promise.all([import(`${SDK}firebase-app.js`), import(`${SDK}firebase-auth.js`), import(`${SDK}firebase-functions.js`), import('./series-login.js?v=225')]);
    const app = initializeApp(CONFIG), auth = A.getAuth(app); if (!window.Kakao) { const s = document.createElement('script'); s.src = 'https://developers.kakao.com/sdk/js/kakao.js'; s.async = true; document.head.append(s); }
    const login = createSeriesLogin({ auth, functions: getFunctions(app, 'us-central1'), source: 'mongeul-world', soopSearchScript: './soop-verify-search.js?v=225', title: '몽글월드 로그인', sdk: { ...A, httpsCallable } });
    for (const k of ['keydown', 'keyup', 'mousedown', 'pointerdown', 'wheel']) login.dialog.addEventListener(k, (e) => e.stopPropagation()); await auth.authStateReady();
    //  카카오를 처음 연결한 사람은 익명 번호를 그대로 쓴다. 공통 창은 이를 모르므로 본인만 읽을 수 있는 '연결됨' 표시를 한 번 읽어 확인한다(익명일 때만)
    const linked = async () => { const u = auth.currentUser; if (!u?.isAnonymous) return false; try { const r = await fetch(`${CONFIG.databaseURL}/users/${encodeURIComponent(u.uid)}/kakaoLinked.json?auth=${encodeURIComponent(await u.getIdToken())}`, { cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) }); return r.ok && (await r.json()) === true; } catch (_) { return false; } };
    const known = async () => (await login.isLoggedIn()) || linked();
    return { ready: () => !!auth.currentUser && !auth.currentUser.isAnonymous, any: () => !!auth.currentUser, /* 익명 번호를 그대로 쓰는 인증 스트리머까지 서버에 물어 확인 */ known, uid: () => (auth.currentUser?.isAnonymous ? '' : auth.currentUser?.uid || ''), require: async (fn) => ((await known()) ? fn() : login.open({ then: fn })), open: (then) => login.open({ then }), token: () => auth.currentUser?.getIdToken(), out: () => A.signOut(auth) };
  })().catch((e) => { kit = null; throw e; });
}
