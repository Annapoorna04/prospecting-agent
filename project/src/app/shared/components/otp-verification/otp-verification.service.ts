import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { UserService } from '../../services/user.service';
import { environment } from '../../../../environments/environment';
import { Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class OtpVerificationService {
  loginData: any;
  constructor(private http: HttpClient, private userService: UserService, @Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      this.loginData = this.userService.getLoginData();
    }
  }

  ismobileverified(mobile: string): Observable<DataResponseType<boolean>> {
    const url = `${environment.aggBaseUrl}/Common/ismobileverified?userID=${this.loginData?.user?.userID || this.loginData?.userID || null}&mobile=${mobile}`;
    return this.http.get<DataResponseType<boolean>>(url);
  }

  // Utility to extract country name as string from any input
  private extractCountryName(country: any): string {
    if (!country) return '';
    if (typeof country === 'string') return country;
    return country.countryName || country.Name || country.common || country.label || country.official || '';
  }

  sendotp(mobile: string, countryName: any): Observable<DataResponseType<boolean>> {
    this.loginData = this.userService.getLoginData();
    const url = `${environment.aggBaseUrl}/Common/sendotp`;
    let payload = {
      userID: this.loginData?.user?.userID || this.loginData?.userID || null,
      phoneNumber: mobile,
      country: this.extractCountryName(countryName)
    }
    return this.http.post<DataResponseType<boolean>>(url, payload);
  }

  verifyotp(mobile: string, otpCode: string, countryName?: any): Observable<DataResponseType<boolean>> {
    const url = `${environment.aggBaseUrl}/Common/verifyotp`;
    let payload: any = {
      userID: this.loginData?.user?.userID || this.loginData?.userID || null,
      otp: otpCode,
      phoneNumber: mobile
    };
    if (countryName) {
      payload.country = this.extractCountryName(countryName);
    }
    return this.http.post<DataResponseType<boolean>>(url, payload);
  }

}
