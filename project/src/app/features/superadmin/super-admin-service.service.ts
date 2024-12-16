import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Payload } from 'echarts';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegisterCompany, StatisticData, SubscribedSuperAdminPayload, SubscribedSuperAdminResponse } from './super-admin-company/super-admin-company.component';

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
    const aggeBaseUrl=`${environment.aggBaseUrl}/Company/getCompanyStatistics??companyID=${companyId}`;
    return this.httpClient.get<StatisticData>(aggeBaseUrl)
  }

  }
  
