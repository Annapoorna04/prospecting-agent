import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegisterCompany, sendReminderPayload, StatisticData, SubscribedSuperAdminPayload, SubscribedSuperAdminResponse, } from './super-admin-company/super-admin-company.component';
import {paymentHistoryPayload }from './super-admin-company/transaction-history/transaction-history.component'
import { IFilterPayload } from './super-admin-freelancers/freelancer-payment-history/freelancer-payment-history.component';
import { activateDeactivatePayload } from './super-admin-jobseekers/super-admin-jobseekers.component';
import { enquiryPayload, sendEnquiry } from './inquiry/inquiry.component';
import { dashboardPayload } from './dashboard/dashboard.component';
import {deactivateCompanyPayload} from './super-admin-company/super-admin-company.component';
import { ReportGenerationRequestDTO, EmailReportRequestDTO } from './report-generation.models';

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
    const aggeBaseUrl =`${environment.aggBaseUrl}/Company/getcompanytransactionhistorysuperadmin`;
    return this.httpClient.post<paymentHistoryPayload>(aggeBaseUrl, paymentHistoryPayload)
    }
    getDeactivateData (companyDeactivatePayload :deactivateCompanyPayload|{}):Observable<any>{
      const aggBaseUrl = `${environment.aggBaseUrl}/Company/deactivateCompanyProfile`
      return this.httpClient.post(aggBaseUrl,companyDeactivatePayload)
    }
  activateDeactivateUser ( activateDeactivateUser : activateDeactivatePayload):Observable<any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Common/activatedeactivateusers`
    return this.httpClient.post<activateDeactivatePayload>(aggBaseUrl,activateDeactivateUser)
  }
  getActivateData (companyId:string | undefined): Observable <any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/activateCompanyProfile?companyID=${companyId}`
    return this.httpClient.get(aggBaseUrl)
  }
  getAccountDetails(companyId:string | undefined):Observable<any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/getcompanyaccountdetailssuperadmin?companyID=${companyId}`
    return this.httpClient.get(aggBaseUrl)
  }
  
  getJobseekersData(viewJobseeker:jobSeekersData| {}):Observable<jobSeekersData>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/getcandidatesbyfilter`
    return this.httpClient.post<jobSeekersData>(aggBaseUrl,viewJobseeker)
  }

  getSendReminder(reminderPayload: sendReminderPayload):Observable<any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Company/sendcompanyprofilereminderemail`
    return this.httpClient.post<sendReminderPayload>(aggBaseUrl,reminderPayload)
  }

  getAllInterviewers(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancersuperadmin`;
    return this.httpClient.post<any>(url, requestPayload);
  }

  getfreelancerinterviewsuperadmin(payload: IFilterPayload){
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancerinterviewsuperadmin`;
    return this.httpClient.post<any>(url, payload); 
  }

  getfreelancerpaymenthistoryforsuperadmin(payload: IFilterPayload){
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancerpaymenthistoryforsuperadmin`;
    return this.httpClient.post<any>(url, payload); 
  }
  getEnquirySuperadmin(payload:enquiryPayload):Observable<any>{
    const aggBaseUrl = `${environment.aggBaseUrl}/Admin/getenquirysuperadmin`;
    return this.httpClient.post<enquiryPayload>(aggBaseUrl,payload)
  }
  getSendenquirySuperadmin(payload:sendEnquiry):Observable<any>{
    const aggBaseUrl =`${environment.aggBaseUrl}/Admin/sendenquiryresponsesuperadmin`;
    return this.httpClient.post<sendEnquiry>(aggBaseUrl,payload)
  }
  getSupportUsers():Observable<any>{
    const url = `${environment.aggBaseUrl}/Admin/getsupportusers`;
    return this.httpClient.get<any>(url);
  }

  getfreelancercardsuperadmin(){
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancercardsuperadmin`;
    return this.httpClient.get<any>(url); 
  }

  getfreelancerassociatedcompanies(userID: number){
    const url = `${environment.aggBaseUrl}/interviewer/getfreelancerassociatedcompanies?userID=${userID}`;
    return this.httpClient.get<any>(url); 
  }

  approveinterviewer(payload: any){
    const url = `${environment.aggBaseUrl}/interviewer/approveinterviewer`;
    return this.httpClient.put<any>(url, payload); 
  }

  rejectinterviewer(payload: any){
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
  activateanddeactivateEnterprise(payload:any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/activatedeactivateenterpriseplan`;
    return this.httpClient.patch<any>(url, payload);
  }

  getservicecategory() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getservicecategory`;
    return this.httpClient.get<any>(url);
  }

  addnewprovidedservice(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/addnewprovidedservice`;
    return this.httpClient.post<any>(url, payload);
  }

  getprovidedservicebyid(id: number){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getprovidedservicebyid?providedServiceID=${id}`;
    return this.httpClient.get<any>(url);
  }

  updateprovidedservice(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/updateprovidedservice`;
    return this.httpClient.put<any>(url, payload);
  }

  getEnterpriseService(payload:any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getenterpriseplan`;
    return this.httpClient.post<any> (url,payload)
  }
  getAddEnterpriseService(payload:any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/addenterpriseplan`;
    return this.httpClient.post<any> (url,payload)
  }
  getEnterpriseById(id:number){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getenterprisebyid?suscriptionID=${id}`;
    return this.httpClient.get<any>(url);
  }

  getServiceEnterprise(){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getprovidedservicesforenterprise`;
    return this.httpClient.get<any>(url);
  }
  getUpdateEnterprise(payload:any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/updateenterpriseplansa`;
    return this.httpClient.put<any>(url,payload);
  }
  getplanconfiguration(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getplanconfiguration`;
    return this.httpClient.post<any>(url, payload);
  }

  activatedeactivateplanconfiguration(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/activatedeactivateplanconfiguration`;
    return this.httpClient.patch<any>(url, payload);
  }

  updateplanconfigurationsa(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/updateplanconfigurationsa`;
    return this.httpClient.put<any>(url, payload);
  }

  getsuscriptionbyid(id: number){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getsuscriptionbyid?suscriptionID=${id}`;
    return this.httpClient.get<any>(url);
  }

  getprovidedservicesforplans(){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getprovidedservicesforplans`;
    return this.httpClient.get<any>(url);
  }

  getsucscriptioncategory(){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getsucscriptioncategory`;
    return this.httpClient.get<any>(url);
  }

  addplanconfiguration(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/addplanconfiguration`;
    return this.httpClient.post<any>(url, payload);
  }
  getcurrencypercountry(){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getcurrencypercountry`;
    return this.httpClient.get<any>(url);
  }

  addcuurencypoints(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/addcuurencypoints`;
    return this.httpClient.post<any>(url, payload);
  }

  updatecurrencypoints(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/updatecurrencypoints`;
    return this.httpClient.put<any>(url, payload);
  }

  activatedeactivatecurrencypoints(payload: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/activatedeactivatecurrencypoints`;
    return this.httpClient.patch<any>(url, payload);
  }

  getcurrencypoints(payload: any){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getcurrencypoints`;
    return this.httpClient.post<any>(url, payload);
  }

  getpointsbyid(id: number){
    const url = `${environment.aggBaseUrl}/SuperAdmin/getpointsbyid?currencyPointID=${id}`;
    return this.httpClient.get<any>(url);
  }

  getDashBoardData(payload:dashboardPayload){
    const url =` ${environment.aggBaseUrl}/SuperAdmin/getsuperadmindashboard`
    return this.httpClient.post<dashboardPayload>(url,payload)
  }

  // Feature & Activity Management
  getallsuperadminfeaturesActivity() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getallsuperadminfeatureactivity`;
    return this.httpClient.get<any>(url)
  }

  getallsuperadminuserswithactivities() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getallsuperadminuserswithactivities`;
    return this.httpClient.get<any>(url)
  }

  updatesuperadminuseractivities(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/updatesuperadminuseractivities`;
    return this.httpClient.put<any>(url, body)
  }

  deletesuperadminuseractivity(userID: number, featureName: string) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/deletesuperadminuseractivity?userID=${userID}&featureName=${encodeURIComponent(featureName)}`;
    return this.httpClient.delete<any>(url)
  }

  // User Management
  getsuperadminusersbyfilter(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getsuperadminusersbyfilter`;
    return this.httpClient.post<any>(url, body)
  }

  invitesuperadminuser(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/invitesuperadminuser`;
    return this.httpClient.post<any>(url, body)
  }

  updatesuperadminuser(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/updatesuperadminuser`;
    return this.httpClient.put<any>(url, body)
  }

  approvesuperadminuser(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/approvesuperadminuser`;
    return this.httpClient.put<any>(url, body)
  }

  rejectsuperadminuser(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/rejectsuperadminuser`;
    return this.httpClient.put<any>(url, body)
  }

  changesuperadminuserstatus(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/changesuperadminuserstatus`;
    return this.httpClient.put<any>(url, body)
  }

  getsuperadminuserdetails(userID: number) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getsuperadminuserdetails?userID=${userID}`;
    return this.httpClient.get<any>(url)
  }

  // Role Management APIs
  getallsuperadminrolesandprivilege() {
    const url = `${environment.aggBaseUrl}/SuperAdmin/getallsuperadminrolesandprivilege`;
    return this.httpClient.get<any>(url)
  }

  addsuperadminrole(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/addsuperadminrole`;
    return this.httpClient.post<any>(url, body)
  }

  updatesuperadminroleprivileges(body: any) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/updatesuperadminroleprivileges`;
    return this.httpClient.put<any>(url, body)
  }

  deletesuperadminroles(roleID: number) {
    const url = `${environment.aggBaseUrl}/SuperAdmin/deletesuperadminroles?superAdminRoleID=${roleID}`;
    return this.httpClient.delete<any>(url)
  }

  getSuperAdminLoginDetails() {
    const url = `${environment.aggBaseUrl}/Account/getSuperAdminLoginDetails`;
    return this.httpClient.get<any>(url)
  }

  generateReport(payload: ReportGenerationRequestDTO): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/generate-report`;
    // Set timeout to 10 minutes (600000ms) for long time intervals that require extensive data processing
    // Note: This extends the timeout for the Observable, but the backend HttpClient timeout (100s) 
    // is configured on the server side and needs to be adjusted there as well
    return this.httpClient.post<any>(url, payload).pipe(
      timeout(600000) // 10 minutes timeout for Observable
    );
  }

  getSingleCompanyReportData(payload: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/get-single-company-report-data`;
    return this.httpClient.post<any>(url, payload).pipe(
      timeout(120000) // 2 minutes timeout for single company
    );
  }

  getReportData(payload: ReportGenerationRequestDTO): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/get-report-data`;
    return this.httpClient.post<any>(url, payload);
  }

  emailReport(payload: EmailReportRequestDTO): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/email-report`;
    return this.httpClient.post<any>(url, payload);
  }

  getSuperAdminsForEmail(): Observable<any> {
    // Reuse existing method
    return this.getSupportUsers();
  }

  generateReportWithQuest(payload: ReportGenerationRequestDTO): Observable<Blob> {
    const url = `${environment.aggBaseUrl}/Report/generate-report-with-quest`;
    return this.httpClient.post(url, payload, {
      responseType: 'blob',
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  startReportGenerationWithQuest(payload: ReportGenerationRequestDTO): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/start-report-generation-with-quest`;
    return this.httpClient.post<any>(url, payload).pipe(
      timeout(30000) // 30 seconds timeout for initial request
    );
  }

  downloadReportPdf(jobId: number): Observable<Blob> {
    const url = `${environment.aggBaseUrl}/Report/download-report-pdf/${jobId}`;
    return this.httpClient.get(url, {
      responseType: 'blob'
    }).pipe(
      timeout(60000) // 60 seconds timeout for download
    );
  }

  startReportGeneration(payload: ReportGenerationRequestDTO): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/start-report-generation`;
    return this.httpClient.post<any>(url, payload).pipe(
      timeout(30000) // 30 seconds timeout for initial request
    );
  }

  getReportStatus(jobId: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/get-report-status/${jobId}`;
    return this.httpClient.get<any>(url).pipe(
      timeout(10000) // 10 seconds timeout for status check
    );
  }

  downloadReport(jobId: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/download-report/${jobId}`;
    return this.httpClient.get<any>(url).pipe(
      timeout(60000) // 60 seconds timeout for download
    );
  }

  cancelReportGeneration(jobId: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/Report/cancel-report/${jobId}`;
    return this.httpClient.post<any>(url, {}).pipe(
      timeout(10000)
    );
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
    sortBy: string,
    isIDVerified?: boolean | null
}
