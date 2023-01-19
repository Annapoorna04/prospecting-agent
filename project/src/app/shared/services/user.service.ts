import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import * as CryptoJS from 'crypto-js'; 

@Injectable({
  providedIn: 'root'
})
export class UserService {
  readonly baseUrl = environment.apiUrl;
  readonly secKey = environment.secKey;

  constructor(private http: HttpClient) { }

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
}
