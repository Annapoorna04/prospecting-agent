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
const TOKEN_KEY = 'auth-token';
const USER_KEY = 'auth-user';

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
  }

  encryptText(input: string): string {
    const encryptedString = CryptoJS.AES.encrypt(input, this.secKey);
    return encryptedString.toString();
  }

  signUp(payload: any) {
    const url = `${this.baseUrl}/Account/register`;

    return this.http.post<any>(url, payload);
  }

  /**
   * Token Storage
   */
  public saveToken(token: string): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.setItem(TOKEN_KEY, token);
  }

  public getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  public isAuthenticated() {
    return true;
    // return this.loggedInUser ? true : false;
  }

  public isEntitled(roles: any) {
    return this.loggedInUser && this.loggedInUser?.roles?.filter((item: any) => roles.includes(item)).length > 0 ;
  }
}
