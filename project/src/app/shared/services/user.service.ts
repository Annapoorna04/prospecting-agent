import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import * as CryptoJS from 'crypto-js';
import { IAppState } from 'src/app/core/store/core.state';
import { Store } from '@ngrx/store';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { ICompanyLoginResponse, ICompanyLoginResponsePayload, ILoginRequestPayload, ISignUpFormGroup, ISignUpRequestPayload } from '../models/signup-model';
import { userRoleConstants } from '../constants/shared.constants';
import { ICompany } from 'src/app/core/interfaces/company';
import { setCurrentCompanyAction } from 'src/app/core/store/company/company.actions';
import { logOutUserAction, setLoginUserAction } from 'src/app/core/store/core.actions';
import { FormGroup } from '@angular/forms';

/**
 * Key variables can be moved to environment files
 */
const tokenKey = 'auth-token';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  readonly baseUrl = environment.apiUrl;
  readonly secKey = environment.secKey;
  readonly captchaVerifyUrl = environment.captchaVerifyUrl;
  readonly aggBaseUrl = environment.aggBaseUrl;

  loggedInUser: ICurrentUser | null = null;

  constructor(private http: HttpClient, private store: Store<IAppState>) {
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);
  }

  setLoginUser(userEmail: string): void {
    sessionStorage.setItem('userEmail', userEmail);
  }

  getLoginUser(): string {
    return sessionStorage.getItem('userEmail') ?? '';
  }

  clearLoginUser(): void {
    sessionStorage.removeItem('userEmail');
    sessionStorage.removeItem(tokenKey);
    this.store.dispatch(logOutUserAction());
  }

  signUp(formGroup: FormGroup<ISignUpFormGroup>) {
    const payload: ISignUpRequestPayload = this.createSignUpPayload(formGroup);
    const url = `${this.aggBaseUrl}/Account/registration`;

    return this.http.post<any>(url, payload);
  }

  createSignUpPayload(formGroup: FormGroup<ISignUpFormGroup>): ISignUpRequestPayload {
    const pass = formGroup.value.password ?? '';
    const passHash = this.encrypt(pass);
    const countryId = formGroup.value.countryID?.toString() ?? '';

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
        url += 'companylogin';
        break;
      case 'candidate':
        url += 'candidatelogin';
        break;
    }

    return this.http.post<any>(url, payload);
  }

  /**
   * Token Storage
   */
  public saveToken(token: string): void {
    sessionStorage.removeItem(tokenKey);
    sessionStorage.setItem(tokenKey, token);
  }

  public getToken(): string | null {
    return sessionStorage.getItem(tokenKey);
  }

  encrypt(input: string) {
    const key = CryptoJS.enc.Utf8.parse(this.secKey);
    const iv = CryptoJS.enc.Utf8.parse(this.secKey);
    const encrypted = CryptoJS.AES.encrypt(
      JSON.stringify(input), key, {
      keySize: 16,
      iv: iv,
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7
    });
    return encrypted.toString();
  }

  decrypt(input: string) {
    const key = CryptoJS.enc.Utf8.parse(this.secKey);
    const iv = CryptoJS.enc.Utf8.parse(this.secKey);

    const decrypted = CryptoJS.AES.decrypt(
      input, key, {
      keySize: 16,
      iv: iv,
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7
    }).toString(CryptoJS.enc.Utf8);

    return decrypted;
  }

  public isAuthenticated() {
    // return !!this.loggedInUser;
    return true;
  }

  public isEntitled(roles: any) {
    // return this.loggedInUser && this.loggedInUser?.roles?.filter((item: any) => roles.includes(item)).length > 0 ;
    return true;
  }

  validateCaptcha(userResponse: string) {
    const captchaPayload = {
      secret: this.secKey,
      response: userResponse
    };

    return this.http.post<any>(this.captchaVerifyUrl, captchaPayload);
  }

  getUserType(loginType: string): string {
    switch (loginType) {
      case 'company':
        return userRoleConstants.companyAdmin;
      case 'candidate':
        return userRoleConstants.candidate;
      case 'interviewer':
        return userRoleConstants.interviewerInternal;
      case 'admin':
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

    const currentCompany: ICompany =
    {
      ...company.companyProfile,
      ...company.users,
      industryRoleID: company.users?.industryRoleID,
      locations: company.locations ?? [],
      countryID: company.users?.countryID,
      stateID: 0,
      cityID: 0,
      zipCode: '',
      mobileCode: mobileIsdCode ? parseInt(mobileIsdCode) : 0,
      mobileNumber,
      phoneCode: phoneIsdCode ? parseInt(phoneIsdCode) : 0,
      phoneNumber,
      createdBy: company.companyProfile?.createdBy,
      createdDate: company.companyProfile?.createdDate,
      modifiedBy: company.companyProfile?.modifiedBy,
      modifiedDate: company.companyProfile?.modifiedDate
    };

    this.store.dispatch(setCurrentCompanyAction({ company: currentCompany }));
  }

  storeCompanyUserProfile(company: ICompanyLoginResponse): void {
    const loggedInUser: ICurrentUser = {
      ...company.users,
      email: company.email,
      userType: company?.userType?.[0],
      roles: company?.userType,
      companyID: company.companyProfile?.companyID      
    };
    this.store.dispatch(setLoginUserAction(loggedInUser));
  }

  storeCandidateUserProfile(candidate: any): void {
    const loggedInUser: ICurrentUser = {
      ...candidate.user,
      userType: candidate?.userType?.[0],
      roles: candidate?.roles,
      companyID: null      
    };
    this.store.dispatch(setLoginUserAction(loggedInUser));
  }
}