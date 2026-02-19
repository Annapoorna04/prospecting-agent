import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getMessaging, onBackgroundMessage } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-sw.js";
// import { onBackgroundMessage } from "firebase/messaging/sw";

const firebaseConfig = {
  apiKey: "AIzaSyADty2DGZPbkwcAhcNTGfuZ5SeNTfzj-1o",
  authDomain: "hiperbrains-828f3.firebaseapp.com",
  projectId: "hiperbrains-828f3",
  storageBucket: "hiperbrains-828f3.firebasestorage.app",
  messagingSenderId: "155950413276",
  appId: "1:155950413276:web:b51e5c18511220668c4b19"
};

const messaging = getMessaging(firebaseApp);

onBackgroundMessage(messaging, (payload) => {
   console.log('[firebase-messaging-sw.js] Received background message ', payload);
   // Customize notification here
   const notificationTitle = payload.notification.title;
    const notificationOptions = {
        body: payload.notification.body,
        icon: '/firebase-logo.png'
    };
 
   self.registration.showNotification(notificationTitle,
     notificationOptions);
 });
