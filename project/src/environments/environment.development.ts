155950413276-lfieqv4lt22jifn8v0d2aj8qtu8edtt8.apps.googleusercontent.com
 export const environment = {
  production: false,
  apiUrl: 'https://aggregatordev.hiperbrains.com/api',
  aggBaseUrl: 'https://aggregatordev.hiperbrains.com/api',
  secKey: 'MTIzNDU2Nzg5MEFCQ0RFRkdISUpLTE1O',
  tokenHeaderKey: 'Authorization',
  tokenHeaderKeyNode: 'x-access-token',
  catpchaSiteKey: '6LfNmRskAAAAAEXFhOWMLR9sKT6dICwM285pJ5oz',
  captchaVerifyUrl: 'https://www.google.com/recaptcha/api/siteverify',
  firebaseConfig: {
    apiKey: "AIzaSyADty2DGZPbkwcAhcNTGfuZ5SeNTfzj-1o",
    authDomain: "hiperbrains-828f3.firebaseapp.com",
    projectId: "hiperbrains-828f3",
    storageBucket: "hiperbrains-828f3.appspot.com",
    messagingSenderId: "155950413276",
    appId: "1:155950413276:web:b51e5c18511220668c4b19"
  },
  linkedIn: {
    clientId: '863zezt5c7zyon',
    scope: 'r_basicprofile openid profile email'
  },
  videocallingBaseUrl: 'https://videocallingdev.hiperbrains.com',
  showOldHiperBrainsToggle: false,
  oldHiperBrainsUrl: 'https://dev.hiperbrains.com',
  featureFlags: {
    twowaysyncupcalendar: true
  },
  microsoftAuth: {
    clientId: 'b86a6136-fdff-4e22-b8ff-4fc914e8f23a',
    authority: 'https://login.microsoftonline.com/d88524c5-2999-4aac-a82a-115ca2a19ad5',
    redirectUri: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4200',
    scopes: ['User.Read', 'Calendars.ReadWrite']
  },
  googleAuth: {
    clientId: '155950413276-lfieqv4lt22jifn8v0d2aj8qtu8edtt8.apps.googleusercontent.com',
    redirectUri: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4200',
    scopes: ['https://www.googleapis.com/auth/calendar', 'https://www.googleapis.com/auth/calendar.events']
  },
  calendarApi: {
    baseUrl: 'https://aggregatordev.hiperbrains.com/api/calendar'
  }
};

