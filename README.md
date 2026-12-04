# Namaz Tracker: setup guide

Ye ek static website hai (build ki zaroorat nahi). Bina setup ke bhi chalti hai (sirf us browser me data save hota hai). Google login aur har user ka alag cloud data ke liye Firebase (free plan kaafi hai) lagana hai, aur hosting Vercel par.

## 1. Firebase (Google login + data)
1. https://console.firebase.google.com par naya project banayen.
2. Build > Authentication > Get started > Sign-in method > **Google** enable karein.
3. Build > Firestore Database > Create database (production mode).
4. Firestore > Rules me `firestore.rules` ka text paste karke Publish karein (har user sirf apna data dekh sakta hai).
5. Project settings > General > Your apps > **Web (</>)** app banayen. Jo `firebaseConfig` mile, uski 4 values `config.js` me paste karein.

## 2. Vercel par deploy
- Sab se asan: https://vercel.com/new ya Vercel dashboard me **is folder ko drag & drop** karein (Framework: Other, build command khali).
- Ya GitHub par push karke repo import karein. Ya terminal me `npx vercel --prod`.

## 3. Domain authorize karna (zaroori)
Firebase > Authentication > Settings > **Authorized domains** me apna Vercel domain (maslan `namaz-tracker.vercel.app`) add karein, warna Google login nahi chalega.

## 4. Mobile par app ki tarah
Phone ke browser me site kholein > Share/Menu > **Add to Home Screen**.

## Data kaise save hota hai
- `users/{uid}` me profile (tareekhen, safar, aamal list, wallpaper settings).
- `users/{uid}/years/{saal}` me us saal ki namazen, qaza ada ka log aur aamal. Sirf badle hue din save hote hain, is liye data chhota rehta hai.
- Offline me bhi chalta hai, internet aate hi sync ho jata hai.

## Files
index.html, styles.css, app.js (screens), model.js (hisaab), logic.js, wallpaper.js (PNG), cloud.js (Firebase), config.js, firestore.rules, vercel.json

## Zabanen
Header me language button hai: Roman Urdu, English, اردو (RTL). Choice us device ke browser me yaad rehti hai. Wallpaper bhi usi zaban me banta hai.
