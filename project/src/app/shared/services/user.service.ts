import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { environment } from '../../../environments/environment';
import { COUNTRY_NAME_TO_ID_MAP } from '../constants/shared.constants';
import * as CryptoJS from 'crypto-js';
import { IAppState } from '../../../app/core/store/core.state';
import { Store } from '@ngrx/store';
import { selectLoggedInUser } from '../../../app/core/store/core.selectors';
import { ICurrentUser } from '../../../app/core/interfaces/current-user';
import {
  ICompanyLoginResponse,
  ILoginRequestPayload,
  ISignUpFormGroup,
  ISignUpRequestPayload,
} from '../models/signup-model';
import { userRoleConstants } from '../constants/shared.constants';
import { ICompany } from '../../../app/core/interfaces/company';
import { setCurrentCompanyAction } from '../../../app/core/store/company/company.actions';
import {
  logOutUserAction,
  setLoginUserAction,
} from '../../../app/core/store/core.actions';
import { FormGroup } from '@angular/forms';
import { isPlatformBrowser } from '@angular/common';
import { PaymentService } from '../../features/company/services/payment.service';
import { Router } from '@angular/router';
import { ILoginData } from '../../features/company/models/company.model';
import { BehaviorSubject, Observable } from 'rxjs';
import { MessageService } from 'primeng/api';

/**
 * Key variables can be moved to environment files
 */
const tokenKey = 'auth-token';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  readonly baseUrl = environment.apiUrl;
  readonly secKey = environment.secKey;
  readonly captchaVerifyUrl = environment.captchaVerifyUrl;
  readonly aggBaseUrl = environment.aggBaseUrl;

  loggedInUser: ICurrentUser | null = null;

  loginPayload = new BehaviorSubject<any>('');
  loginPayload$ = this.loginPayload.asObservable();

  constructor(
    private http: HttpClient,
    private store: Store<IAppState>,
    private router: Router,
    private paypalService: PaymentService,
    private toastService: MessageService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.store
      .select(selectLoggedInUser)
      .subscribe((user) => (this.loggedInUser = user));
  }


  MFASetup(email: string): Observable<DataResponseType<{ authenticatorKey: string }>> {
    const url = `${this.aggBaseUrl}/Account/MFASetup?email=${email}`;
    return this.http.get<any>(url);
  }

  postMFAClient(payload: { code: string, email: string }) {
    const url = `${this.aggBaseUrl}/Account/MFAClient`;
    return this.http.post<any>(url, payload);
  }

  login2FA(payload: { email: string, userType: string, mfaCode: string }) {
    let endPoint: string = '';
    switch (payload.userType) {
      case userRoleConstants.interviewerExternal:
        endPoint = 'interviewerlogin2FA';
        break;
      case userRoleConstants.candidate:
        endPoint = 'CandidateLogin2FA';
        break;
      default:
        endPoint = 'CompanyLogin2FA'
        break;
    }
    const url = `${this.aggBaseUrl}/Account/${endPoint}`;
    return this.http.post<any>(url, payload);
  }

  checkMFA(email: string): Observable<any> {
    const url = `${this.aggBaseUrl}/Common/CheckMFA?email=${email}`;
    return this.http.get<any>(url);
  }

  verifyMFA(): Observable<any> {
    const url = `${this.aggBaseUrl}/api/verify-mfa`;
    return this.http.post<any>(url, { code: this.loggedInUser?.phone });
  }

  disableMfa(email: string): Observable<any> {
    const url = `${this.aggBaseUrl}/Account/DisableMfa?email=${email}`;
    return this.http.get<any>(url);
  }



  navigateToDashboard() {
    if (typeof window !== 'undefined' && window.localStorage) {
      const logdata = localStorage.getItem('loginData');
      let loginData: any = {}
      if (logdata)
        loginData = JSON.parse(logdata)
      let userType: any = loginData?.userType?.[0];

      switch (userType) {
        case userRoleConstants.companyAdmin:
          this.router.navigate(['/company/dashboard']);
          break;
        case userRoleConstants.candidate:
          this.router.navigate(['/jobseeker/candidate-dashboard']);
          break;
        case userRoleConstants.interviewerExternal:
          this.router.navigate(['/interviewer/dashboard']);
          break;
        default:
      }
    }
  }

  verifyRecaptcha(token: string) {
    const url = `http://192.168.1.193:3000/verify-recaptcha`;
    const body = {
      response: token,
      host: window.location.hostname
    };
    return this.http.post<any>(url, body);
  }

  setLoginUser(userEmail: string): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('userEmail', userEmail);
    }
  }

  setCount(email: any, count: any) {
    localStorage.setItem(`${email}paymentcount`, count.toString());
  }

  setTimer(email: any) {
    const timerDurationInSeconds = 2 * 60 * 60;
    const currentTime = Math.floor(new Date().getTime() / 1000);
    const expirationTime = currentTime + timerDurationInSeconds;
    localStorage.setItem(
      `${email}timerDurationInSeconds`,
      expirationTime.toString()
    );
  }

  getTimer(email: any) {
    let temp: any = localStorage.getItem(`${email}timerDurationInSeconds`);
    const storedExpirationTime = parseInt(temp, 10);
    const currentTimeNow = Math.floor(new Date().getTime() / 1000);

    if (storedExpirationTime && currentTimeNow < storedExpirationTime) {
      const timeRemaining = storedExpirationTime - currentTimeNow;
      const hours = Math.floor(timeRemaining / 3600);
      const minutes = Math.floor((timeRemaining % 3600) / 60);
      if (hours > 0 && minutes > 0) {
        return `${hours} hour ${minutes} min`;
      } else if (hours > 0) {
        return `${hours} hour`;
      } else if (minutes > 0) {
        return `${minutes} min`;
      } else {
        return 'Less than a minute';
      }
    } else {
      return 'Timer expired';
    }
  }

  getLoginUser(): string {
    if (isPlatformBrowser(this.platformId)) {
      let loginData: any = localStorage.getItem('loginData');
      if (loginData) {
        loginData = JSON.parse(loginData);
        return loginData?.email ?? '';
      }
    }
    return '';
  }

  getLoginData(): string | ILoginData {
    if (isPlatformBrowser(this.platformId)) {
      let loginData: any = localStorage.getItem('loginData')
      if (loginData) {
        loginData = JSON.parse(loginData)
        return loginData ?? '';
      }
    }
    return '';
  }

  toastMessage(summary: any, severity: any, detail: any) {
    this.toastService.add({
      summary: summary,
      severity: severity,
      detail: detail
    });
  }

  isCompanyCreated() {
    let loginData: any = localStorage.getItem('loginData');
    if (loginData) {
      loginData = JSON.parse(loginData);
      if (loginData?.companyID === 0 || loginData?.companyID) {
        return false;
      } else return true;
    }
    return false;
  }

  setErrorMassage(errorMassage: string): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('errorMassage', errorMassage);
    }
  }

  getErrorMassage(): string {
    if (isPlatformBrowser(this.platformId)) {
      return sessionStorage.getItem('errorMassage') ?? '';
    } else return '';
  }

  clearLoginUser(showUnauthorized?: string, message?: string): void {
    const keysToExclude = [
      'payment-transaction-detils',
      'errorPaymentApi',
      'paymentcount',
      'timerDurationInSeconds',
    ];
    if (isPlatformBrowser(this.platformId)) {

      this.clearLocalStorageExcept(keysToExclude);
      this.clearSessionStorageExcept(['FCM_TOKEN', 'redirectAfterLogin'])
      this.store.dispatch(logOutUserAction());
      if(showUnauthorized === 'error'){
        sessionStorage.setItem("status", message || '')
      }
    }
  }

  clearLocalStorageExcept(excludedKeys: string[]): void {
    const keysToRemove: string[] = [];
  
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && !excludedKeys.includes(key) && !excludedKeys.some(excludedKey => key.endsWith(excludedKey))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });
  }

  clearSessionStorageExcept(keysToKeep: string[]) {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    // Store the values of the keys you want to keep
    const valuesToKeep: any = {};
    keysToKeep.forEach(key => {
      const value = sessionStorage.getItem(key);
      if (value !== null) {
        valuesToKeep[key] = value;
      }
    });

    // Clear all session storage
    sessionStorage.clear();
    // Restore the saved values back to session storage
    for (const key in valuesToKeep) {
      sessionStorage.setItem(key, valuesToKeep[key]);
    }
    
    if (valuesToKeep['redirectAfterLogin']) {
      // console.log('UserService: Preserved redirectAfterLogin:', valuesToKeep['redirectAfterLogin']);
    }
  }

  signUp(formGroup: FormGroup<ISignUpFormGroup>) {
    const payload: ISignUpRequestPayload = this.createSignUpPayload(formGroup);
    const url = `${this.aggBaseUrl}/Account/registration`;

    return this.http.post<any>(url, payload);
  }

  candidatesignUp(data: any) {
    const url = `${this.aggBaseUrl}/Account/candidate-registration`;
    return this.http.post<any>(url, data);
  }

  interviewerSignUp(formGroup: FormGroup<ISignUpFormGroup>) {
    const payload: ISignUpRequestPayload = this.createSignUpPayload(formGroup);
    const url = `${this.aggBaseUrl}/Account/interviewer-registration`;

    return this.http.post<any>(url, payload);
  }

  createSignUpPayload(
    formGroup: FormGroup<ISignUpFormGroup>
  ): ISignUpRequestPayload {
    let countryId = formGroup.value.countryID?.toString() ?? '';
    
    // Handle case where countryID might be a country name instead of ID
    if (isNaN(Number(countryId))) {
      // If it's a string (country name), look up the ID
      const countryName = countryId;
      countryId = COUNTRY_NAME_TO_ID_MAP[countryName]?.toString() ?? '0';
    }
    
    /**
     * Default password is already getting generated by backend
     * so UI will pass blank password
     */
    let passHash = '';
    if (formGroup.controls.userType.value !== 'COMPANY_USER') {
      passHash = formGroup.value.password ?? '';
    }

    const signUpPayload: ISignUpRequestPayload = {
      email: formGroup.value.email ?? '',
      userType: formGroup.value.userType ?? '',
      password: passHash,
      countryID: parseInt(countryId) ?? 0,
      companyName: formGroup.value.companyName ?? '',
      firstName: formGroup.value.firstName ?? '',
      lastName: formGroup.value.lastName ?? '',
    };

    return signUpPayload;
  }

  login(payload: ILoginRequestPayload, loginType?: string) {
    let url = `${this.aggBaseUrl}/Account/`;

    switch (loginType) {
      case 'company':
        url += 'companyuserlogin';
        // url += 'companylogin';
        break;
      case 'candidate':
        url += 'candidatelogin';
        break;
      case 'interviewer':
        url += 'interviewerlogin';
        break;
      case 'superAdmin':
        url += 'superAdminLogin';
        payload.userType = loginType;
        break;
      case 'virtualInterviewAdmin':
        url += 'interivewlogin';
        break;
      case 'virtualInterview':
        url += 'interivewlogin';
        break;
    }

    // const headers = new HttpHeaders({
    //   'Content-Type': 'application/json',
    //   // Add other headers if needed
    // });
    // return this.http.post<any>(url, payload,{ headers,withCredentials: true});
    return this.http.post<any>(url, payload);
  }
/** public key */
  getPublicKey(): Observable<{ data: any; message: string; statusCode: number; success: boolean }> {
    return this.http.get<{data: any[]; message: string; statusCode: number; success: boolean }>(`${this.baseUrl}/common/generatepublickey`);
  }

  /**
   * Token Storage
   */
  public saveToken(token: string): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem(tokenKey);
      sessionStorage.setItem(tokenKey, token);
    }
  }

  public saveRefreshToken(token: string): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("refresh-token");
      localStorage.setItem("refresh-token", token);
    }
  }

  public saveRefreshTokenOnSession(token: string): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem("refresh-token");
      sessionStorage.setItem("refresh-token", token);
    }
  }

  public getToken(): string | null {
    if (isPlatformBrowser(this.platformId)) {
      return sessionStorage.getItem(tokenKey);
    } else return null;
  }

  public getRefreshToken(): string | null {
    if (isPlatformBrowser(this.platformId)) {
      const rememberMe = localStorage.getItem('rememberMe') === 'true';
      if(rememberMe){
        return localStorage.getItem('refresh-token');
      } else {
        return sessionStorage.getItem('refresh-token');
      }
    } else return null;
  }

  encrypt(input: string) {
    const key = CryptoJS.enc.Utf8.parse(this.secKey);
    const iv = CryptoJS.enc.Utf8.parse(this.secKey);
    const encrypted = CryptoJS.AES.encrypt(JSON.stringify(input), key, {
      keySize: 16,
      iv: iv,
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7,
    });
    return encrypted.toString();
  }

  decrypt(input: string) {
    const key = CryptoJS.enc.Utf8.parse(this.secKey);
    const iv = CryptoJS.enc.Utf8.parse(this.secKey);

    const decrypted = CryptoJS.AES.decrypt(input, key, {
      keySize: 16,
      iv: iv,
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7,
    }).toString(CryptoJS.enc.Utf8);

    return decrypted;
  }

  public hasCompanyProfile() {
    let loginData: any = localStorage.getItem('loginData');
    if (loginData) {
      loginData = JSON.parse(loginData);
      return loginData.companyID;
    }
    return null;
  }

  public isAuthenticated() {
    return !!this.loggedInUser;
    // return true;
  }

  public isEntitled(roles: any) {
    return (
      this.loggedInUser &&
      this.loggedInUser?.roles?.filter((item: any) => roles?.includes(item))
        .length > 0
    );
  }

  public isPaymentDone() {
    let loginData: any;

    if (isPlatformBrowser(this.platformId)) {
      loginData = localStorage.getItem('loginData');
      if (loginData) {

        loginData = JSON.parse(loginData);
        if (
          loginData?.subscriptionID &&
          loginData?.subscriptionExpiryDate

        ) {
          return true;
        } else {
          return false;
        }
      }
    }
    return loginData?.subscriptionID;
  }

  validateCaptcha(userResponse: string) {
    const captchaPayload = {
      secret: this.secKey,
      response: userResponse,
    };

    return this.http.post<any>(this.captchaVerifyUrl, captchaPayload);
  }

  getUserType(loginType: string): string {
    switch (loginType?.toLowerCase()) {
      case 'company':
        return userRoleConstants.companyAdmin;
      case 'candidate':
        return userRoleConstants.candidate;
      case 'interviewer':
        // return userRoleConstants.interviewerInternal;
        return userRoleConstants.interviewerExternal;
      case 'admin':
      case 'superadmin':
        return userRoleConstants.superAdmin;
      default:
        return '';
    }
  }

  storeCompanyProfile(company: ICompanyLoginResponse): void {
    const mobileIsdCode = company.users?.mobile?.toString().split('-')?.[0];
    const mobileNumber = company.users?.mobile?.toString().split('-')?.[1];

    const phoneIsdCode = company.users?.phone?.toString().split('-')?.[0];
    const phoneNumber = company.users?.phone?.toString()?.split('-')?.[1];

    const currentCompany: ICompany = {
      ...company.companyProfile,
      ...company.users,
      // industryRoleID: company.users?.industryRoleID,
      locations: company.locations ?? [],
      countryID: company?.countryID,
      stateID: 0,
      cityID: 0,
      zipCode: '',
      // mobileCode: mobileIsdCode ? parseInt(mobileIsdCode) : 0,
      // mobileNumber,
      companyName: company?.companyName,
      userID: company?.userID,
      companyCode: null,
      containerName: null,
      phoneCode: phoneIsdCode ? parseInt(phoneIsdCode) : 0,
      phoneNumber,
      createdBy: company?.companyProfile?.createdBy,
      createdDate: company?.companyProfile?.createdDate,
      modifiedBy: company?.companyProfile?.modifiedBy,
      modifiedDate: company?.companyProfile?.modifiedDate,
      benefits: company?.companyBenefits,
      companyID: company?.companyID || 0,
    };

    this.store.dispatch(setCurrentCompanyAction({ company: currentCompany }));
  }

  storeCompanyUserProfile(company: ICompanyLoginResponse): void {
    const loggedInUser: ICurrentUser = {
      firstName: company?.firstName,
      lastname: company?.lastName,
      email: company?.email,
      userType: company?.userType?.[0],
      roles: company?.userType,
      companyID: company?.companyID || 0,
      userID: company?.userID,
      countryID: company?.countryID,
    };
    this.store.dispatch(setLoginUserAction(loggedInUser));
  }

  storeCandidateUserProfile(candidate: any): void {
    const loggedInUser: ICurrentUser = {
      ...candidate.user,
      userType: candidate?.userType?.[0],
      roles: candidate?.roles,
      companyID: null,
    };
    this.store.dispatch(setLoginUserAction(loggedInUser));
  }

  storeInterviewerUserProfile(interviewer: any): void {
    const loggedInUser: ICurrentUser = {
      ...interviewer.user,
      userType: interviewer?.userType?.[0],
      roles: interviewer?.roles,
      companyID: null,
    };
    this.store.dispatch(setLoginUserAction(loggedInUser));
  }

  getNewToken(refreshToken: any){
    let loginData: any = this.getLoginData();
    let payload = {
      email: loginData.email,
      refreshToken: refreshToken,
      userType: loginData.userType[0]
    }
    return this.http.post(`${environment.aggBaseUrl}/Account/refresh-token`, payload);
  }

  logout(){
    let email = (this.getLoginData() as any).email;
    return this.http.post(`${environment.aggBaseUrl}/Account/logout`, {email});
  }

  exchangeLinkedInCode(code: string, userType: 'CANDIDATE' | 'INTERVIEWER'): Observable<any> {
    const url = `${this.aggBaseUrl}/Account/LinkedInCallback`;
    const body = {
      code: code,
      userType: userType
    };
    return this.http.post<any>(url, body);
  }

  userHasPassword(email: string): Observable<any> {
    const url = `${this.aggBaseUrl}/Account/userhaspassword?email=${encodeURIComponent(email)}`;
    return this.http.get<any>(url);
  }
  
  resetPasswordWithToken(payload: { email: string; token: string; newPassword: string; confirmPassword: string }): Observable<any> {
    const url = `${this.aggBaseUrl}/Account/resetpassword`;

    return this.http.post<any>(url, {
      email: payload.email,
      token: payload.token,
      password: payload.newPassword,
      confirmPassword: payload.confirmPassword
    });
  }

  deleteProfilePhoto(userID: number): Observable<any> {
    return this.http.delete<any>(`${this.aggBaseUrl}/Account/deleteprofilephoto`, {
      params: new HttpParams().set('userID', userID.toString())
    });
  }
}
