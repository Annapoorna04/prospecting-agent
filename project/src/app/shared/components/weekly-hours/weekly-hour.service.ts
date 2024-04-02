import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable, map, of } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Injectable()
export class AvailabilityService {
    loginData: any = localStorage.getItem('loginData')
    constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object) {
        if (isPlatformBrowser(this.platformId)) {
            this.loginData = JSON.parse(this.loginData)
        }
    }

    getAvailabilityByUser() {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${this.loginData.userID}`;
        return this.http.get(url);
    }

    getAvailabilityByUserRedirect(token:any) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getuseravailability?token=${token}`;
        return this.http.get<any>(url)
    }


    generateTimeArray(): { name: string, value: string }[] {
        const times: { name: string, value: string }[] = [];
        const ampm = ['AM', 'PM'];

        for (let h = 0; h < 24; h++) { // Change loop condition to go up to 23 for hours
            for (let m = 0; m < 60; m += 30) {
                const hour24 = h; // No need to do h % 24, it's already within 24-hour format
                const hour = (hour24 === 0) ? 12 : (hour24 > 12 ? hour24 - 12 : hour24);
                const minute = (m < 10) ? '0' + m : m;
                const period = ampm[Math.floor(h / 12)];
                times.push({ name: `${hour}:${minute} ${period}`, value: `${hour24}:${minute}` });
            }
        }
        return times;
    }


}
