import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegisterCompany, sendReminderPayload, StatisticData, SubscribedSuperAdminPayload, SubscribedSuperAdminResponse, } from './super-admin-company/super-admin-company.component';
import { paymentHistoryPayload } from './super-admin-company/transaction-history/transaction-history.component'
import { IFilterPayload } from './super-admin-freelancers/freelancer-payment-history/freelancer-payment-history.component';
import { activateDeactivatePayload } from './super-admin-jobseekers/super-admin-jobseekers.component';
import { enquiryPayload, sendEnquiry } from './inquiry/inquiry.component';
import { dashboardPayload } from './dashboard/dashboard.component';
import { deactivateCompanyPayload } from './super-admin-company/super-admin-company.component';

@Injectable({
  providedIn: 'root'
})
export class SuperAdminServiceService {


  constructor(private httpClient: HttpClient) {

  }
  getSuperAdminProfile(subscribedSuperAdminPayload: SubscribedSuperAdminPayload | {}): Observable<SubscribedSuperAdminResponse> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/getSubscribedCompanyProfileForSuperAdmin`;
    return this.httpClient.post<SubscribedSuperAdminResponse>(aggBaseUrl, subscribedSuperAdminPayload);

  }
  getRegisterAdminProfile(registercomapany: RegisterCompany | {}): Observable<any> {
    const aggeBaseUrl = `${environment.aggBaseUrl}/Company/getRegisterPendingCompanyProfileForSuperAdmin`
    return this.httpClient.post<RegisterCompany>(aggeBaseUrl, registercomapany)
  }
  getStatisticsData(companyId: string | undefined): Observable<any> {
    const aggeBaseUrl = `${environment.aggBaseUrl}/Company/getCompanyStatistics?companyID=${companyId}`;
    return this.httpClient.get<StatisticData>(aggeBaseUrl)
  }
  getPaymentHistoryData(paymentHistoryPayload: paymentHistoryPayload | {}): Observable<any> {
    const aggeBaseUrl = `${environment.aggBaseUrl}/Company/getcompanytransactionhistorysuperadmin`;
    return this.httpClient.post<paymentHistoryPayload>(aggeBaseUrl, paymentHistoryPayload)
  }
  getDeactivateData(companyDeactivatePayload: deactivateCompanyPayload | {}): Observable<any> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/deactivateCompanyProfile`
    return this.httpClient.post(aggBaseUrl, companyDeactivatePayload)
  }
  activateDeactivateUser(activateDeactivateUser: activateDeactivatePayload): Observable<any> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Common/activatedeactivateusers`
    return this.httpClient.post<activateDeactivatePayload>(aggBaseUrl, activateDeactivateUser)
  }
  getActivateData(companyId: string | undefined): Observable<any> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/activateCompanyProfile?companyID=${companyId}`
    return this.httpClient.get(aggBaseUrl)
  }
  getAccountDetails(companyId: string | undefined): Observable<any> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/getcompanyaccountdetailssuperadmin?companyID=${companyId}`
    return this.httpClient.get(aggBaseUrl)
  }

  getJobseekersData(viewJobseeker: jobSeekersData | {}): Observable<jobSeekersData> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/getcandidatesbyfilter`
    return this.httpClient.post<jobSeekersData>(aggBaseUrl, viewJobseeker)
  }

  getSendReminder(reminderPayload: sendReminderPayload): Observable<any> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/sendcompanyprofilereminderemail`
    return this.httpClient.post<sendReminderPayload>(aggBaseUrl, reminderPayload)
  }

  getAllInterviewers(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancersuperadmin`;
    return this.httpClient.post<any>(url, requestPayload);
  }

  getfreelancerinterviewsuperadmin(payload: IFilterPayload) {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancerinterviewsuperadmin`;
    return this.httpClient.post<any>(url, payload);
  }

  getfreelancerpaymenthistoryforsuperadmin(payload: IFilterPayload) {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancerpaymenthistoryforsuperadmin`;
    return this.httpClient.post<any>(url, payload);
  }
  getEnquirySuperadmin(payload: enquiryPayload): Observable<any> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Admin/getenquirysuperadmin`;
    return this.httpClient.post<enquiryPayload>(aggBaseUrl, payload)
  }
  getSendenquirySuperadmin(payload: sendEnquiry): Observable<any> {
    const aggBaseUrl = `${environment.aggBaseUrl}/Admin/sendenquiryresponsesuperadmin`;
    return this.httpClient.post<sendEnquiry>(aggBaseUrl, payload)
  }
  getSupportUsers(): Observable<any> {
    const url = `${environment.aggBaseUrl}/Admin/getsupportusers`;
    return this.httpClient.get<any>(url);
  }

  getfreelancercardsuperadmin() {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancercardsuperadmin`;
    return this.httpClient.get<any>(url);
  }

  getfreelancerassociatedcompanies(userID: number) {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancerassociatedcompanies?userID=${userID}`;
    return this.httpClient.get<any>(url);
  }

  approveinterviewer(payload: any) {
    const url = `${environment.aggBaseUrl}/interviewer/approveinterviewer`;
    return this.httpClient.put<any>(url, payload);
  }

  rejectinterviewer(payload: any) {
    const url = `${environment.aggBaseUrl}/interviewer/rejectinterviewer`;
    return this.httpClient.put<any>(url, payload);
  }

  getprovidedservices(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getprovidedservices`;
    return this.httpClient.post<any>(url, payload);
  }

  activateanddeactivateservice(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/activateanddeactivateservice`;
    return this.httpClient.patch<any>(url, payload);
  }
  activateanddeactivateEnterprise(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/activatedeactivateenterpriseplan`;
    return this.httpClient.patch<any>(url, payload);
  }

  getservicecategory() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getservicecategory`;
    return this.httpClient.get<any>(url);
  }

  addnewprovidedservice(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/addnewprovidedservice`;
    return this.httpClient.post<any>(url, payload);
  }

  getprovidedservicebyid(id: number) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getprovidedservicebyid?providedServiceID=${id}`;
    return this.httpClient.get<any>(url);
  }

  updateprovidedservice(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/updateprovidedservice`;
    return this.httpClient.put<any>(url, payload);
  }

  getEnterpriseService(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getenterpriseplan`;
    return this.httpClient.post<any>(url, payload)
  }
  getAddEnterpriseService(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/addenterpriseplan`;
    return this.httpClient.post<any>(url, payload)
  }
  getEnterpriseById(id: number) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getenterprisebyid?suscriptionID=${id}`;
    return this.httpClient.get<any>(url);
  }

  getServiceEnterprise() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getprovidedservicesforenterprise`;
    return this.httpClient.get<any>(url);
  }
  getUpdateEnterprise(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/updateenterpriseplansa`;
    return this.httpClient.put<any>(url, payload);
  }
  getplanconfiguration(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getplanconfiguration`;
    return this.httpClient.post<any>(url, payload);
  }

  activatedeactivateplanconfiguration(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/activatedeactivateplanconfiguration`;
    return this.httpClient.patch<any>(url, payload);
  }

  updateplanconfigurationsa(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/updateplanconfigurationsa`;
    return this.httpClient.put<any>(url, payload);
  }

  getsuscriptionbyid(id: number) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getsuscriptionbyid?suscriptionID=${id}`;
    return this.httpClient.get<any>(url);
  }

  getprovidedservicesforplans() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getprovidedservicesforplans`;
    return this.httpClient.get<any>(url);
  }

  getsucscriptioncategory() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getsucscriptioncategory`;
    return this.httpClient.get<any>(url);
  }

  addplanconfiguration(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/addplanconfiguration`;
    return this.httpClient.post<any>(url, payload);
  }
  getcurrencypercountry() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getcurrencypercountry`;
    return this.httpClient.get<any>(url);
  }

  addcuurencypoints(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/addcuurencypoints`;
    return this.httpClient.post<any>(url, payload);
  }

  updatecurrencypoints(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/updatecurrencypoints`;
    return this.httpClient.put<any>(url, payload);
  }

  activatedeactivatecurrencypoints(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/activatedeactivatecurrencypoints`;
    return this.httpClient.patch<any>(url, payload);
  }

  getcurrencypoints(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getcurrencypoints`;
    return this.httpClient.post<any>(url, payload);
  }

  getpointsbyid(id: number) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getpointsbyid?currencyPointID=${id}`;
    return this.httpClient.get<any>(url);
  }

  getDashBoardData(payload: dashboardPayload) {
    const url = ` ${environment.aggBaseUrl}/SuperAdmin/getsuperadmindashboard`
    return this.httpClient.post<dashboardPayload>(url, payload)
  }

  getFreelancerInterviewDetails(userID: number, interviewScheduleID?: number) {
    let url = `${environment.aggBaseUrl}/interviewer/getfreelancerinterviewdetailsforsuperadmin?userID=${userID}`;
    if (interviewScheduleID) {
      url += `&interviewScheduleID=${interviewScheduleID}`;
    }
    return this.httpClient.get<any>(url);
  }

  getFreelancerInterviewTimeline(userID: number) {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancerinterviewtimeline?userID=${userID}`;
    return this.httpClient.get<any>(url);
  }

  // Freelancer Coding Interview Methods
  scheduleFreelancerCodingTest(payload: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/interviewer/schedulefreelancercodingtest`;
    return this.httpClient.post<any>(url, payload);
  }

  rescheduleFreelancerCodingTest(interviewID: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/interviewer/reschedulefreelancercodingtest/${interviewID}`;
    return this.httpClient.post<any>(url, {});
  }

  // Freelancer Virtual Interview Methods
  scheduleFreelancerVirtualInterview(payload: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/interviewer/schedulefreelancervirtualinterview`;
    return this.httpClient.post<any>(url, payload);
  }

  rescheduleFreelancerVirtualInterview(interviewID: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/interviewer/reschedulefreelancervirtualinterview/${interviewID}`;
    return this.httpClient.post<any>(url, {});
  }

  // Reschedule Bot Interview
  rescheduleFreelancerBotInterview(interviewID: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/FreelancerInterview/reschedulefreelancerbot?interviewID=${interviewID}`;
    return this.httpClient.post<any>(url, {});
  }

}


export interface jobSeekersData {
  searchParameter: string,
  location: [],
  skills: [],
  minExp: number,
  maxExp: number,
  minSal: number,
  maxSal: number,
  currentCompany: string,
  currentDesignation: string,
  departmentAndRole: [],
  industry: [],
  pageOffSet: number,
  pageSize: number,
  sortBy: string,
  companyID?: number | null
}
