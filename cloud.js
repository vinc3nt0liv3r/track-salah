import { firebaseConfig } from './config.js';
const V = '10.12.2';
const base = `https://www.gstatic.com/firebasejs/${V}/`;
let A, fs, auth, db;
const cbs = [];
export const onUser = f => cbs.push(f);

export async function init() {
  const [app, au, st] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-auth.js'),
    import(base + 'firebase-firestore.js'),
  ]);
  A = au; fs = st;
  const a = app.initializeApp(firebaseConfig);
  auth = au.getAuth(a);
  try {
    db = st.initializeFirestore(a, { localCache: st.persistentLocalCache({ tabManager: st.persistentMultipleTabManager() }) });
  } catch { db = st.getFirestore(a); }
  return new Promise(res => {
    let first = true;
    au.onAuthStateChanged(auth, u => { if (first) { first = false; res(u); } else cbs.forEach(f => f(u)); });
  });
}
export async function signIn() {
  const prov = new A.GoogleAuthProvider();
  try { await A.signInWithPopup(auth, prov); }
  catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) await A.signInWithRedirect(auth, prov);
    else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') throw e;
  }
}
export const signOut = () => A.signOut(auth);
export async function loadAll(uid) {
  const pr = await fs.getDoc(fs.doc(db, 'users', uid));
  const ys = await fs.getDocs(fs.collection(db, 'users', uid, 'years'));
  const years = {};
  ys.forEach(d => { const v = d.data(); years[d.id] = { d: v.d || {}, qa: v.qa || {}, x: v.x || {} }; });
  return { profile: pr.exists() ? pr.data().profile || null : null, years };
}
export const saveProfile = (uid, p) => fs.setDoc(fs.doc(db, 'users', uid), { profile: p, updatedAt: Date.now() }, { merge: true });
export const saveYear = (uid, y, o) => fs.setDoc(fs.doc(db, 'users', uid, 'years', String(y)), o);
export const wipe = async uid => {
  const ys = await fs.getDocs(fs.collection(db, 'users', uid, 'years'));
  await Promise.all(ys.docs.map(d => fs.deleteDoc(d.ref)));
  await fs.deleteDoc(fs.doc(db, 'users', uid));
};
