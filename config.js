// Firebase web config (ye keys public hoti hain; data ki hifazat firestore.rules se hoti hai).
export const firebaseConfig = {
  apiKey: "AIzaSyCmqlMbbL7XsmyH-kCtTJeJsuikcE0MacQ",
  authDomain: "track-salah-d2058.firebaseapp.com",
  projectId: "track-salah-d2058",
  storageBucket: "track-salah-d2058.firebasestorage.app",
  messagingSenderId: "69469323041",
  appId: "1:69469323041:web:84190965bb8e67c56d0860",
};
export const cloudEnabled = !firebaseConfig.apiKey.startsWith("PASTE");
