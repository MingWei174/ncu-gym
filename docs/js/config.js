// 好友圈用的 Firebase 設定。null = 還沒開通，其他功能照常運作。開通步驟在 README「開通好友圈」。
// 這組值是公開的識別碼，不是密碼，可以放在 public repo；資料由 firestore.rules 保護。
export const FIREBASE = {
  apiKey: "AIzaSyD376sfO8AFS79WbZNmcKuPFUDKqukawrQ",
  authDomain: "ncu-gym.firebaseapp.com",
  projectId: "ncu-gym",
  storageBucket: "ncu-gym.firebasestorage.app",
  messagingSenderId: "662686447074",
  appId: "1:662686447074:web:7c21efca1fba2d4ca4f5bb",
};

// 拍照算熱量、跟阿鐵聊天用的 reCAPTCHA 網站金鑰（也是公開的）。空的 = 還沒開通，拍照按鈕不會出現。步驟在 README「開通 AI」。
export const RECAPTCHA = '6LdE-k4uAAAAAOj-JeZSpHZ6Ym41R4Z-59H3KgQB';
