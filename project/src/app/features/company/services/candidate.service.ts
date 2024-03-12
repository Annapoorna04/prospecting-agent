import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { environment } from "../../../../environments/environment";


@Injectable({
    providedIn: 'root'
})
export class CandidateService {

    constructor(private http:HttpClient){
    }

    getJobSeeker(requestPayload:any) {
        const url = `${environment.aggBaseUrl}/Company/getcandidatesbyfilter`;
        return this.http.post<any>(url, requestPayload);
      }
}

