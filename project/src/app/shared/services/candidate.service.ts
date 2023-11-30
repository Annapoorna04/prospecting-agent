import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CandidateSharedService {

  constructor(private http: HttpClient) { }

  registerThroughInvite(candidate: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Account/candidate-registration`, candidate);
  }
}
