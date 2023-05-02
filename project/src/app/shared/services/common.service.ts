import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { IMasterData } from '../models/master-data.model';
import { ISignUpFormGroup } from '../models/signup-model';
import { RegisterValidators } from '../validators/register-validators';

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

  uploadCompanyLogo(files: any) {
    let url = `${environment.aggBaseUrl}/Company/uploadcompanylogo`;
    const formData = new FormData();
    formData.append('file', files[0]);
    return this.http.put(url, formData);
  }

  createSignUpForm(): FormGroup<ISignUpFormGroup> {
    return new FormGroup<ISignUpFormGroup>({
      companyName: new FormControl(''),
      countryID: new FormControl(0, [Validators.required]),
      email: new FormControl('', [Validators.required, Validators.email]),
      password: new FormControl('', [Validators.required, Validators.pattern(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/gm)]),
      confirmPassword: new FormControl('', [Validators.required]),
      firstName: new FormControl('', [Validators.required]),
      lastName: new FormControl('', [Validators.required]),
      userType: new FormControl(''),
      terms: new FormControl(false)
    }, [RegisterValidators.match('password', 'confirmPassword')]);
  }

  validateInvitation(data: any): Observable<any> {
    // return this.http.post(`${environment.aggBaseUrl}/Company/validateinvite?cIID=${data.cIID}&iID=${data.iID}&cID=${data.cID}`, {});
    return this.http.post(`${environment.aggBaseUrl}/Company/validateinvite`, data);
  }

  reinviteCandidate(data: any): Observable<any> {
    // return this.http.post(`${environment.aggBaseUrl}/Company/validateinvite?cIID=${data.cIID}&iID=${data.iID}&cID=${data.cID}`, {});
    return this.http.put(`${environment.aggBaseUrl}/Company/reinvitecandidate`, data);
  }

  verifyEmail(email: string, token: string): Observable<any> {
    const decodedToken = decodeURI(token);
    return this.http.get(`${environment.aggBaseUrl}/Account/confirmemail?token=${decodedToken}&email=${email}`);
  }
}
