// Firebase console se apni web-app ki config yahan paste karein (README dekhein).
// Jab tak "PASTE" likha hai, app sirf local mode (is device ke browser me) chalegi.
export const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  appId: "PASTE_APP_ID",
};
export const cloudEnabled = !firebaseConfig.apiKey.startsWith("PASTE");
