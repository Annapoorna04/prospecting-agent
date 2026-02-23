export const environment = {
  production: false,
  apiUrl: 'https://hbaggregator.hiperbraindemo.com/api',
  aggBaseUrl: 'https://hbaggregator.hiperbraindemo.com/api',
  secKey: 'MTIzNDU2Nzg5MEFCQ0RFRkdISUpLTE1O',
  tokenHeaderKey: 'Authorization',
  tokenHeaderKeyNode: 'x-access-token',
  catpchaSiteKey: '6LfNmRskAAAAAEXFhOWMLR9sKT6dICwM285pJ5oz',
  captchaVerifyUrl: 'https://www.google.com/recaptcha/api/siteverify',
  firebaseConfig: {
    apiKey: "AIzaSyCQ7RZjfJM5W3jwmuVemWBpmNDCof8C4pw",
    authDomain: "notificationtest-10604.firebaseapp.com",
    projectId: "notificationtest-10604",
    storageBucket: "notificationtest-10604.appspot.com",
    messagingSenderId: "606119128839",
    appId: "1:606119128839:web:40634e08c155cb7b7f1fa2",
    measurementId: "G-3PDNV114MW"
  },
  linkedIn: {
    clientId: '863zezt5c7zyon',
    scope: 'r_basicprofile openid profile email'
  },
  showOldHiperBrainsToggle: false,
  showLanguageDropdown: false,
  oldHiperBrainsUrl: 'https://qa.hiperbrains.com',
  featureFlags: {
    twowaysyncupcalendar: true
  },
  microsoftAuth: {
    clientId: 'b86a6136-fdff-4e22-b8ff-4fc914e8f23a',
    authority: 'https://login.microsoftonline.com/organizations',
    redirectUri: typeof window !== 'undefined' ? window.location.origin : 'https://qa.hiperbrains.com',
    scopes: ['User.Read', 'Calendars.ReadWrite', 'offline_access','Calendars.Read']
  },
  googleAuth: {
    clientId: '155950413276-q99070ro748cbfb2o3b4g996iu6jptcs.apps.googleusercontent.com',
    redirectUri: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4200',
    scopes: ['https://www.googleapis.com/auth/calendar', 'https://www.googleapis.com/auth/calendar.events']
  },
  calendarApi: {
    baseUrl: 'https://hbaggregator.hiperbraindemo.com/api/calendar'
  }
};
