import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Store } from "@ngrx/store";
import { getDefaultCompany } from "../../../core/interfaces/company";
import { IAppState } from "../../../core/store/core.state";
import { environment } from "../../../../environments/environment";
import { BehaviorSubject, Observable, map, mergeMap, retryWhen, throwError, timer } from "rxjs";


@Injectable({
    providedIn: 'root'
})
export class PaymentService {
    private clientId = 'AdoXaKmy6VLVoqFXH0TMdtQHEPVcpsPwRCxd73T2U3X1HE-jIrAA3BmeWjH6I0BfKPSb_2AAkl8ng1HB'; // roshan
    private clientSecret = 'EP0n3nhx_CniSRuZ8-vOASl77mfISvc2lPbeD7au_a4zp1xdS53HG0fg2P8tww0jiJF-Xen6jeuiyfAy'; // roshan
    // private clientId = 'AVuMAlMnL3nObce02DIhrNrtJ_Qr5mw5x6w-Gr7_vk6lFo_4CaQydqvo1Se7qyVL9GVV95k8qQx-p9sJ'; // sacdea
    // private clientSecret = 'EATeJGh5GQ4tsr0TwiqKW6Xw_5puVMp6wczNQhz8SUrtyDoMriEJlwpGL83AqofWjExY4I3Sj_5hI7MZ'; // sacdea
    // private paypalTokenUrl = 'https://api-m.sandbox.paypal.com/v1/oauth2/token';
    private paypalTokenUrl = '';
    currentCompany: any

    paymentErrorHaldlingSubject = new BehaviorSubject<boolean>(false);

    constructor(private store: Store<IAppState>, private http: HttpClient) {
        this.currentCompany = getDefaultCompany();
    }

    get paymentStatus() {
        return this.paymentErrorHaldlingSubject.asObservable();
    }

    hasTimestampPassed(targetTimestamp: string): boolean {
        const targetDate = new Date(targetTimestamp);
        const currentDate = new Date();
        return targetDate < currentDate;
    }


    updatePaymentSubject(newValue: boolean) {
        this.paymentErrorHaldlingSubject.next(newValue);
    }

    fetchSubscriptionPlan() {
        return this.http.get<any>(`${environment.aggBaseUrl}/Common/getsubscription`).pipe(map((response: any) => {
            return response
        }))
    }

    getsubscriptionpackage() {
        return this.http.get(`${environment.aggBaseUrl}/Common/getsubscriptionpackage`)
    }

    stripeCheckout(payload: any) {
        return this.http.post<any>(`${environment.aggBaseUrl}/Payment/createpayment`, payload).pipe(map((response: any) => {
            return response
        }))
    }

    generateAccessToken() {
        const body = 'grant_type=client_credentials';
        const headers = new HttpHeaders()
            .set('Content-Type', 'application/x-www-form-urlencoded')
            .set('Authorization', 'Basic ' + btoa(`${this.clientId}:${this.clientSecret}`));
        return this.http.post(this.paypalTokenUrl, body, { headers });
    }



    createPaymentIntent(body: any): Observable<any> {
        return this.http.post<any>(`${environment.aggBaseUrl}/payment/createpaymentandsubscription`, body)
    }

    getPaymentDetails(paymentId: any) {
        return this.http.get<any>(`${environment.aggBaseUrl}/Payment/getPaymentDetails?paymentId=${paymentId}`,)
    }

    savePaymentDetails(body: any) {
        return this.http.post<any>(`${environment.aggBaseUrl}/Payment/success`, body)
    }

    createsubscriptionplan(body: any) {
        return this.http.post<any>(`${environment.aggBaseUrl}/Payment/createsubscriptionplan`, body)
    }

    private readonly retryDelay = 5000;

    retryablePaymentIntent(body: any): Observable<any> {
        return this.http.post<any>(`${environment.aggBaseUrl}/payment/createpaymentandsubscription`, body).pipe(
            retryWhen(errors => errors.pipe(
                mergeMap((error, retryCount) => {
                    if (this.isRetryableError(error)) {
                        // Retry after a delay
                        return timer(this.retryDelay);
                    }
                    // If max retries reached or error is not retryable, propagate the error
                    return throwError(error);
                })
            ))
        );
    }

    private isRetryableError(error: any): boolean {
        // return error.status === 500 || error.status === 503;
        return true
    }

    generateOrderDetails(data: any, authToken: any) {
        const headers = new HttpHeaders()
            .set('Authorization', 'Bearer ' + authToken);
        return this.http.get(`https://api-m.sandbox.paypal.com/v2/checkout/orders/${data}`, { headers });
    }

    getDataForPayment() {
        return this.http.get<any>(`${environment.aggBaseUrl}/Payment/GetCompanySubscriptionDetails?companycode=codehimalaya9873`).pipe(map((response: any) => {
            return response
        }))
    }

    post(url: string, body: any) {
        return this.http.post<any>(`${environment.aggBaseUrl}/${url}`, body)
    }

    GetCompanySubscriptionPlanDetails(companyID: number) {
        return this.http.get(`${environment.aggBaseUrl}/Payment/GetCompanySubscriptionPlanDetails?companyID=${companyID}`)
    }

    degradesubscription(payload: any) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/degradesubscription`, payload)
    }

    upgradesubscription(payload: any) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/upgradesubscription`, payload)
    }

    calculationforstartertoproupgrade(payload: any) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/calculationforstartertoproupgrade`, payload)
    }

    buytopuprecharge(payload: any) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/buytopuprecharge`, payload)
    }

    gettopup(companyID: number, companySubscriptionPlanID: number) {
        return this.http.get(`${environment.aggBaseUrl}/common/gettopup?companyID=${companyID}&companySubscriptionPlanID=${companySubscriptionPlanID}`)
    }

    getCompanyPointLogDetail(companyID: number, page?: number, pageSize?: number): Observable<any> {
        let url = `${environment.aggBaseUrl}/Payment/getcompanypointlog?companyID=${companyID}`;
        if (page !== undefined) {
            url += `&page=${page}`;
        }
        if (pageSize !== undefined) {
            url += `&pageSize=${pageSize}`;
        }
        return this.http.get<any>(url);
    }

    getprovidedservices(isEnterprise: boolean): Observable<any> {
        const url = `${environment.aggBaseUrl}/Payment/getprovidedservices?isEnterprise=${isEnterprise}`;
        return this.http.get<any>(url);
    }

    renewsubscription(payload: any) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/renewsubscription`, payload)
    }

    checkstripeaccountexists(userID: number) {
        return this.http.get(`${environment.aggBaseUrl}/Payment/checkstripeaccountexists?userID=${userID}`)
    }

    getupdateonboardinglink(userID: number) {
        return this.http.get(`${environment.aggBaseUrl}/Payment/getupdateonboardinglink?userID=${userID}`)
    }

    createstripeconnectaccount(payload: { email: string, userID: number, createdBy: string, countryCode: string }) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/createstripeconnectaccount`, payload)
    }

    payout(payload: { amount: number, userID: number, createdBy: string, currency: string }) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/payout`, payload)
    }

    transactionhistory(userID: number) {
        return this.http.get(`${environment.aggBaseUrl}/Payment/transactionhistory?userID=${userID}`)
    }

    idVerificationPayment(payload: { paymentID: number, userID: number, currency: string, createdBy: string, domain: string, returnURL: string }) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/createidverificationpayment`, payload);
    }

    sucessIdVerificationPayment(payload: { paymentID: number, userID: number, currency: string, createdBy: string, domain: string }) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/sucesspaymentidverification`, payload);
    }
}