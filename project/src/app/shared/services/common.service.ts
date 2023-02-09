import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { IMasterData } from '../models/master-data.model';

@Injectable({
  providedIn: 'root'
})
export class CommonService {

  sidebarCollapsed$: BehaviorSubject<boolean> = new BehaviorSubject(false);
  readonly aggBaseUrl = environment.aggBaseUrl;

  constructor(private http: HttpClient) { }

  handleSidebarCollpase() {
    this.sidebarCollapsed$.next(!this.sidebarCollapsed$.getValue());
  }

  getMasterData(): Observable<IMasterData> {
    const url = `${this.aggBaseUrl}/Common/getmasterdata`;

    return this.http.get<IMasterData>(url);
  }
}
