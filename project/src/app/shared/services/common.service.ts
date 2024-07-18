import { HttpClient, HttpHeaders, HttpRequest } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { IMasterData } from '../models/master-data.model';
import { RegisterValidators } from '../validators/register-validators';
import { IChangePasswordForm, IChangePasswordFormGroup, IForgotPasswordForm, IResetPasswordForm, IResetPasswordFormGroup } from '../models/shared.models';
import { IAppState } from '../../core/store/core.state';
import { Store, select } from '@ngrx/store';
import { selectLoggedInUserEmail } from '../../core/store/core.selectors';
import * as CryptoJS from 'crypto-js';
import { UserService } from './user.service';
import { ContactUsFormGroup } from '../models/contact.model';
import { validateEmailWithTwoDotsMax } from '../validators/email-validators';
import { ICandidateSignUpFormGroup, ISignUpFormGroup } from '../models/signup-model';


@Injectable({
  providedIn: 'root'
})
export class CommonService {

  sidebarCollapsed$: BehaviorSubject<boolean> = new BehaviorSubject(false);
  readonly aggBaseUrl = environment.aggBaseUrl;
  readonly secKey = environment.secKey;
  tempEmail:any;

  constructor(private http: HttpClient, private store: Store<IAppState>,private userService: UserService) {
    this.tempEmail = this.userService.getLoginUser()
    //console.log('email',this.tempEmail)
   }

  handleSidebarCollpase() {
    this.sidebarCollapsed$.next(!this.sidebarCollapsed$.getValue());
  }

  getMasterData(): Observable<IMasterData> {
    const url = `${this.aggBaseUrl}/Common/getmasterdata`;

    return this.http.get<IMasterData>(url);
  }

  uploadCompanyLogo(companyId:number,files: any) {
    let url = `${environment.aggBaseUrl}/Company/uploadcompanylogo?companyId=`+ companyId;
    const formData = new FormData();
    formData.append('file', files[0]);
    return this.http.post(url, formData);
  }

  createSignUpForm(): FormGroup<ISignUpFormGroup> {
    return new FormGroup<ISignUpFormGroup>({
      companyName: new FormControl(''),
      countryID: new FormControl(null, [Validators.required]),
      email: new FormControl('', [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax]),
      password: new FormControl('', [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,20}$')]),
      confirmPassword: new FormControl('', [Validators.required]),
      firstName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z]+$/), Validators.minLength(3), Validators.maxLength(50)]),
      lastName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z]+$/), Validators.minLength(3),  Validators.maxLength(50)]),
      userType: new FormControl(''),
      terms: new FormControl(false)
    }, [RegisterValidators.match('password', 'confirmPassword')]);
  }

  createCandidateSignUpForm(): FormGroup<ICandidateSignUpFormGroup> {
    return new FormGroup<ICandidateSignUpFormGroup>({
      mobile: new FormControl(''),
      phoneISDCode: new FormControl(null, [Validators.required]),
      countryID: new FormControl(null, [Validators.required]),
      email: new FormControl('', [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax]),
      password: new FormControl('', [Validators.required, Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[#@_$!^%*?&-])[A-Za-z\\d#@_$!^%*?&-]{8,20}$')]),
      confirmPassword: new FormControl('', [Validators.required]),
      firstName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z]+$/), Validators.minLength(3), Validators.maxLength(50)]),
      lastName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z]+$/), Validators.minLength(3),  Validators.maxLength(50)]),
      userType: new FormControl(''),
      terms: new FormControl(false)
    }, [RegisterValidators.match('password', 'confirmPassword')]);
  }
  
  resendEmailVerification(emailId: string): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/Account/resendverificationemail`, {email:emailId,token:''});
  }

  validateInvitation(data: any): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/Company/validateinvite`, data);
  }

  reinviteCandidate(data: any): Observable<any> {
    return this.http.put(`${environment.aggBaseUrl}/Company/reinvitecandidate`, data);
  }

  verifyEmail(email: string, token: string): Observable<any> {
    const data = { token: decodeURI(token), email: email };
    return this.http.post(`${environment.aggBaseUrl}/Account/confirmemail`, data).pipe(
      map((response: any) => {
        //console.log(response)
        return response;
      })
    );
  }

  resendverificationemail(email: string, token: string){
    const data = {token: decodeURI(token), email: email};
    return this.http.post(`${environment.aggBaseUrl}/Account/resendverificationemail`, data)
  }

  changePassword(data: IChangePasswordForm): Observable<changePasswordResponse> {
    return this.http.post<changePasswordResponse>(`${environment.aggBaseUrl}/Account/changepassword`, data);
  }

  encrypt(input: string) {
    const key = CryptoJS.enc.Utf8.parse(this.secKey);
    const iv = CryptoJS.enc.Utf8.parse(this.secKey);
    const encrypted = CryptoJS.AES.encrypt(
      JSON.stringify(input), key, {
      keySize: 16,
      iv: iv,
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7
    });
    return encrypted.toString();
  }

  decrypt(input: string) {
    const key = CryptoJS.enc.Utf8.parse(this.secKey);
    const iv = CryptoJS.enc.Utf8.parse(this.secKey);

    const decrypted = CryptoJS.AES.decrypt(
      input, key, {
      keySize: 16,
      iv: iv,
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7
    }).toString(CryptoJS.enc.Utf8);

    return decrypted;
  }

  
  sendContactUs(data: ContactUsFormGroup): Observable<ContactUsPost>{
    return this.http.post<ContactUsPost>(`${environment.aggBaseUrl}/Admin/createenquiry`, data);
  }

  forgotPassword(Email: string): Observable<forgotPasswordResponse> {
    return this.http.post<forgotPasswordResponse>(`${environment.aggBaseUrl}/Account/forgotpassword`, {Email});
  }
  
  resetPassword(data:IResetPasswordForm): Observable<resetPasswordResponse> {
    return this.http.post<resetPasswordResponse>(`${environment.aggBaseUrl}/Account/resetpassword`, data);
  }

  setPassword(data:IResetPasswordForm): Observable<resetPasswordResponse> {
    return this.http.post<resetPasswordResponse>(`${environment.aggBaseUrl}/Account/setpassword`, data);
  }

  candidategetslots(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/candidategetslots?token=${token}`);
  }

   getpreferredslotsforreschedule(params: any, token: string) {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/getpreferredslotsforreschedule`, {
      params: {
        jobPostID: params.jobPostID,
        candidateUserID: params.candidateUserID,
        interviewerUserID: params.interviewerUserID
      },
      headers: headers
    });
  }

  candidatesubmitslots(data: any) {
    return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/candidatesubmitslots`, data);
  }

  submitpreferredslotsforreschedule(data: any) {
    return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/submitpreferredslotsforreschedule`, data);
  }

  isImageValid(imageUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = imageUrl;
    });
  }

  CheckSlotAvailabilityForReschedule(userID: number){
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/checkslotavailabilityforreschedule?userID=${userID}`);
  }

  InviteInterviewersToMatchCandidateSlot(payload: {
    interviewScheduleID: number,
    candidateUserID: number,
    interviewerUserID: number,
    jobPostID: number,
    userID: number
  }){
    return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/InviteInterviewersToMatchCandidateSlot`, payload);
  }

  rescheduleInterview(payload: {
    interviewScheduleID: number,
    candidateUserID: number,
    interviewerUserID: number | null,
    jobPostID: number,
    userID: number
  }) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/RescheduleInterview`;
    return this.http.post<any>(url, payload);
  }
}

export type ContactUsPost = Prettier<DataResponseType<ContactUsFormGroup>>
export type resetPasswordResponse = Prettier<DataResponseType<IResetPasswordForm>>
export type changePasswordResponse = Prettier<DataResponseType<IChangePasswordForm>>
export type forgotPasswordResponse = Prettier<DataResponseType<IForgotPasswordForm>>