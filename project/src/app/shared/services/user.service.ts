import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import * as CryptoJS from 'crypto-js'; 
import { IAppState } from 'src/app/core/store/core.reducer';
import { Store } from '@ngrx/store';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';

/**
 * Key variables can be moved to environment files
 */
const tokenKey = 'auth-token';
const userKey = 'auth-user';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  readonly baseUrl = environment.apiUrl;
  readonly secKey = environment.secKey;
  loggedInUser: ICurrentUser | null = null;
  testUser = {
    firstName: 'Test',
    lastName: 'User',
    roles: ['COMPANY_ADMIN', 'CANDIDATE'],
    email: 'test@test.com',
    userId: 1,
    companyId: 1
  };

  constructor(private http: HttpClient, private store: Store<IAppState>) {
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user ?? this.testUser);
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
  }

  signUp(payload: any) {
    const url = `${this.baseUrl}/Account/register`;

    return this.http.post<any>(url, payload);
  }

  login(payload: any) {
    const url = `${this.baseUrl}/Account/login`;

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
    return true;
    // return this.loggedInUser ? true : false;
  }

  public isEntitled(roles: any) {
    return this.loggedInUser && this.loggedInUser?.roles?.filter((item: any) => roles.includes(item)).length > 0 ;
  }

  validateCaptcha(userResponse: string) {
    const url = 'https://www.google.com/recaptcha/api/siteverify';
    const captchaPayload = {
      secret: this.secKey,
      response: userResponse
    };

    return this.http.post<any>(url, captchaPayload);
  }
}
