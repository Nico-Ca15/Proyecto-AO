// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBrBv6JWCS5rtb6gEQpvn1ub_q70rnP4Yc",
  authDomain: "ahorcado-386a5.firebaseapp.com",
  databaseURL: "https://ahorcado-386a5-default-rtdb.firebaseio.com",
  projectId: "ahorcado-386a5",
  storageBucket: "ahorcado-386a5.firebasestorage.app",
  messagingSenderId: "29888144478",
  appId: "1:29888144478:web:0b76f2bbe0a9a4da24c0cf",
  measurementId: "G-QJ9PSGMK5D"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);