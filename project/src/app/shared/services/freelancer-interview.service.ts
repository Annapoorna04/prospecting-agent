import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class FreelancerInterviewService {
    private readonly baseUrl = `${environment.aggBaseUrl}/ScheduleInterview`;

    constructor(private http: HttpClient) { }

    getBotQuestions(token: string, interviewID: number, userID: number): Observable<any> {
        return this.http.get(`${this.baseUrl}/getfreelancerbotquestions?token=${token}&interviewID=${interviewID}&userID=${userID}`);
    }

    rescheduleBot(interviewID: number): Observable<any> {
        return this.http.post(`${this.baseUrl}/reschedulefreelancerbot?interviewID=${interviewID}`, {});
    }

    submitBotInterview(interviewID: number, token: string): Observable<any> {
        return this.http.post(`${this.baseUrl}/submitfreelancerbotinterview?interviewID=${interviewID}&token=${token}`, {});
    }

    getBotInterviewDetails(interviewID: number): Observable<any> {
        return this.http.get(`${this.baseUrl}/getfreelancerbotinterviewdetails?interviewID=${interviewID}`);
    }

    getStatusTimeline(freelancerId: number): Observable<any[]> {
        return this.http.get<any[]>(`${environment.aggBaseUrl}/freelancers/${freelancerId}/interview/status`);
    }

    submitFeedback(freelancerId: number, feedback: any): Observable<any> {
        return this.http.post<any>(`${environment.aggBaseUrl}/freelancers/${freelancerId}/interview/feedback`, feedback);
    }
}
