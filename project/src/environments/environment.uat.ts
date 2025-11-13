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
  oldHiperBrainsUrl: 'https://qa.hiperbrains.com',
  featureFlags: {
    twowaysyncupcalendar: true
  },
  microsoftAuth: {
    clientId: 'b86a6136-fdff-4e22-b8ff-4fc914e8f23a',
    authority: 'https://login.microsoftonline.com/d88524c5-2999-4aac-a82a-115ca2a19ad5',
    redirectUri: typeof window !== 'undefined' ? window.location.origin : 'https://qa.hiperbrains.com',
    scopes: ['User.Read', 'Calendars.ReadWrite']
  },
  calendarApi: {
    baseUrl: 'https://hbaggregator.hiperbraindemo.com/api/calendar'
  }
};
