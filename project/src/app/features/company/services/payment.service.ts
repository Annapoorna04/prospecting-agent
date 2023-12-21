import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Store } from "@ngrx/store";
import { getDefaultCompany } from "../../../core/interfaces/company";
import { IAppState } from "../../../core/store/core.state";
import { environment } from "../../../../environments/environment";
import { Observable, catchError, interval, map, mergeMap, of, retryWhen, take, throwError } from "rxjs";


@Injectable({
    providedIn: 'root'
})
export class PaymentService {
    private clientId = 'AdoXaKmy6VLVoqFXH0TMdtQHEPVcpsPwRCxd73T2U3X1HE-jIrAA3BmeWjH6I0BfKPSb_2AAkl8ng1HB';
    private clientSecret = 'EP0n3nhx_CniSRuZ8-vOASl77mfISvc2lPbeD7au_a4zp1xdS53HG0fg2P8tww0jiJF-Xen6jeuiyfAy';
    private paypalTokenUrl = 'https://api-m.sandbox.paypal.com/v1/oauth2/token';
    currentCompany: any

    constructor(private store: Store<IAppState>, private http: HttpClient) {
        this.currentCompany = getDefaultCompany();
    }

    fetchSubscriptionPlan() {
        return this.http.get<any>(`${environment.aggBaseUrl}/Common/getsubscription`).pipe(map((response: any) => {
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


    retryPaymentIntent(): Observable<any> {
        let payload:any = sessionStorage.getItem('payment-transaction-detils')
        payload = JSON.parse(payload)
        return this.retryHttpRequest(() => this.http.post<any>(`${environment.aggBaseUrl}/payment/createpaymentandsubscription`, payload));
    }

    private retryHttpRequest<T>(request: () => Observable<T>, delayMs = 10000): Observable<T> {
        return request().pipe(
            catchError((error: any) => {
                return throwError(error).pipe(
                    retryWhen(errors => {
                        return errors.pipe(
                            mergeMap(err => {
                                return interval(delayMs).pipe(take(1));
                            })
                        );
                    })
                );
            })
        );
    }


    generateOrderDetails(data: any, authToken: any) {
        const headers = new HttpHeaders()
            .set('Authorization', 'Bearer ' + authToken);
        return this.http.get(`https://api-m.sandbox.paypal.com/v2/checkout/orders/${data}`, { headers });
    }

}