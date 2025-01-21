import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Payload } from 'echarts';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegisterCompany, StatisticData, SubscribedSuperAdminPayload, SubscribedSuperAdminResponse, } from './super-admin-company/super-admin-company.component';
import {paymentHistoryPayload }from './super-admin-company/transaction-history/transaction-history.component'

@Injectable({
  providedIn: 'root'
})
export class SuperAdminServiceService {
  
  
  constructor(private httpClient: HttpClient) { 
    
  }
  getSuperAdminProfile(subscribedSuperAdminPayload: SubscribedSuperAdminPayload|{}): Observable<SubscribedSuperAdminResponse> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/getSubscribedCompanyProfileForSuperAdmin`;
    return this.httpClient.post<SubscribedSuperAdminResponse>(aggBaseUrl, subscribedSuperAdminPayload);
    
  }
  getRegisterAdminProfile(registercomapany:RegisterCompany | {}): Observable <any>{
    const aggeBaseUrl =`${environment.aggBaseUrl}/Company/getRegisterPendingCompanyProfileForSuperAdmin`
    return this.httpClient.post<RegisterCompany>(aggeBaseUrl, registercomapany)
  }
  getStatisticsData(companyId:string | undefined):Observable<any>{
    const aggeBaseUrl=`${environment.aggBaseUrl}/Company/getCompanyStatistics?companyID=${companyId}`;
    return this.httpClient.get<StatisticData>(aggeBaseUrl)
  }
  getPaymentHistoryData(paymentHistoryPayload:paymentHistoryPayload|{}):Observable <any>{
    const aggeBaseUrl =`${environment.aggBaseUrl}/Company/GetCompanyPaymentHistory`;
    return this.httpClient.post<paymentHistoryPayload>(aggeBaseUrl, paymentHistoryPayload)
  }
  getDeactivateData (companyId :string | undefined):Observable<any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/deactivateCompanyProfile?companyID=${companyId}`
    return this.httpClient.get(aggBaseUrl)
  }
  getBlockedData (userID:string| undefined ):Observable<any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/deactivateCompanyProfile?userID=${userID}`
    return this.httpClient.get(aggBaseUrl)
  }
  getActivateData (companyId:string | undefined): Observable <any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/activateCompanyProfile?companyID=${companyId}`
    return this.httpClient.get(aggBaseUrl)
  }
  
  getJobseekersData(viewJobseeker:jobSeekersData| {}):Observable<jobSeekersData>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/getcandidatesbyfilter`
    return this.httpClient.post<jobSeekersData>(aggBaseUrl,viewJobseeker)
  }

  getSendReminder(email:string | undefined):Observable<any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/sendcompanyprofilereminderemail?email=${email}`
    return this.httpClient.get (aggBaseUrl)
  }

  getAllInterviewers(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancersuperadmin`;
    return this.httpClient.post<any>(url, requestPayload);
  }
}
  

export interface jobSeekersData{
    searchParameter: string,
    location: [],
    skills:[],
    minExp: number,
    maxExp: number,
    minSal: number,
    maxSal: number,
    currentCompany: string,
    currentDesignation: string,
    departmentAndRole: [],
    industry: [ ],
    pageOffSet: number,
    pageSize: number,
    sortBy: string
}