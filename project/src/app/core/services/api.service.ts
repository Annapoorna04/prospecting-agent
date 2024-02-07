import { Injectable } from "@angular/core";
import {
    HttpClient, HttpErrorResponse
} from "@angular/common/http";
import { Observable, of, throwError } from "rxjs";
import { catchError } from "rxjs/operators";
import { environment } from "../../../environments/environment";

@Injectable({
    providedIn: "root"
})
export class ApiService {
    constructor(private _http: HttpClient) {
    }

    get<T>(url: string, option?: any): Observable<T> {
        return this._http
            //.get<T>(`${environment.apiUrl}/${url}`, option)
            //.post<T>(`${url}`, { userID: 35 })
            .get<T>(`${url}`, option)
            .pipe(catchError(this._handlerError()));
    }

    private _handlerError() {
        return (error: HttpErrorResponse): Observable<any> => {
            return throwError(() => error);
        };
    }
    routeResolverError(error: HttpErrorResponse): Observable<any> {
        this._handlerError();
        // this._router.navigate(['/404']).then();
        return of(error);
    }
}