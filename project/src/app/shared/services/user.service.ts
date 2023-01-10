import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  constructor() { }

  setLoginUser(userEmail: string): void {
    sessionStorage.setItem('userEmail', userEmail);
  }

  getLoginUser(): string {
    return sessionStorage.getItem('userEmail') ?? '';
  }

  clearLoginUser(): void {
    sessionStorage.removeItem('userEmail');
  }
}
