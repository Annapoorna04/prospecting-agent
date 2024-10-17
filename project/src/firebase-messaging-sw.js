import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getMessaging, onBackgroundMessage } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-sw.js";
// import { onBackgroundMessage } from "firebase/messaging/sw";

const firebaseApp = initializeApp({
   apiKey: "AIzaSyCQ7RZjfJM5W3jwmuVemWBpmNDCof8C4pw",
   authDomain: "notificationtest-10604.firebaseapp.com",
   projectId: "notificationtest-10604",
   storageBucket: "notificationtest-10604.appspot.com",
   messagingSenderId: "606119128839",
   appId: "1:606119128839:web:40634e08c155cb7b7f1fa2",
   measurementId: "G-3PDNV114MW"
});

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