import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { BehaviorSubject, Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { IMasterData } from '../models/master-data.model';
import { RegisterValidators } from '../validators/register-validators';
import { IChangePasswordForm, IForgotPasswordForm, IResetPasswordForm } from '../models/shared.models';
import { IAppState } from '../../core/store/core.state';
import { Store, select } from '@ngrx/store';
import * as CryptoJS from 'crypto-js';
import { UserService } from './user.service';
import { ContactUsFormGroup } from '../models/contact.model';
import { validateEmailWithTwoDotsMax } from '../validators/email-validators';
import { ICandidateSignUpFormGroup, ISignUpFormGroup } from '../models/signup-model';
import { isPlatformBrowser } from '@angular/common';
import { DateTime } from 'luxon';


@Injectable({
  providedIn: 'root'
})
export class CommonService {

  currentTiemZone: any
  sidebarCollapsed$: BehaviorSubject<boolean> = new BehaviorSubject(false);
  readonly aggBaseUrl = environment.aggBaseUrl;
  readonly secKey = environment.secKey;
  tempEmail: any;
  creditPoints$: BehaviorSubject<number> = new BehaviorSubject(0)
  creditBalance$: BehaviorSubject<any> = new BehaviorSubject({})
  profileImageUpdated$: BehaviorSubject<boolean> = new BehaviorSubject(false)

  constructor(private http: HttpClient, private userService: UserService, @Inject(PLATFORM_ID) private platformId: Object,) {
    this.tempEmail = this.userService.getLoginUser()
    if (isPlatformBrowser(this.platformId)) {
      this.currentTiemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
  }

  handleSidebarCollpase() {
    this.sidebarCollapsed$.next(!this.sidebarCollapsed$.getValue());
  }

  getMasterData(): Observable<IMasterData> {
    const url = `${this.aggBaseUrl}/Common/getmasterdata`;

    return this.http.get<IMasterData>(url);
  }

  getRand(): number {
    return Math.floor(Math.random() * 1000) + 1;
  }

  uploadCompanyLogo(companyId: number, files: any) {
    let url = `${environment.aggBaseUrl}/Company/uploadcompanylogo?companyId=` + companyId;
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
      firstName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z][a-zA-Z\s'-]*$/), Validators.minLength(3), Validators.maxLength(50)]),
      lastName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z][a-zA-Z\s'-]*$/), Validators.minLength(3), Validators.maxLength(50)]),
      userType: new FormControl(''),
      terms: new FormControl(false),
      mobile: new FormControl(''),
      phoneISDCode: new FormControl(null)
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
      firstName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z][a-zA-Z\s'-]*$/), Validators.minLength(3), Validators.maxLength(50)]),
      lastName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z][a-zA-Z\s'-]*$/), Validators.minLength(3), Validators.maxLength(50)]),
      userType: new FormControl(''),
      terms: new FormControl(false)
    }, [RegisterValidators.match('password', 'confirmPassword')]);
  }

  resendEmailVerification(emailId: string): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/Account/resendverificationemail`, { email: emailId, token: '' });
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
        return response;
      })
    );
  }

  resendverificationemail(email: string, token: string) {
    const data = { token: decodeURI(token), email: email };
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

  sendContactUs(data: ContactUsFormGroup): Observable<ContactUsPost> {
    return this.http.post<ContactUsPost>(`${environment.aggBaseUrl}/Admin/createenquiry`, data);
  }

  forgotPassword(Email: string): Observable<forgotPasswordResponse> {
    return this.http.post<forgotPasswordResponse>(`${environment.aggBaseUrl}/Account/forgotpassword`, { Email });
  }

  resetPassword(data: IResetPasswordForm): Observable<resetPasswordResponse> {
    return this.http.post<resetPasswordResponse>(`${environment.aggBaseUrl}/Account/resetpassword`, data);
  }

  setPassword(data: IResetPasswordForm): Observable<resetPasswordResponse> {
    return this.http.post<resetPasswordResponse>(`${environment.aggBaseUrl}/Account/setpassword`, data);
  }

  candidategetslots(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/candidategetslots?token=${token}`);
  }

  getpreferredslotsforreschedule(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/getpreferredslotsforreschedule?token=${token}`);
  }

  notifyPocByEmail(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/triggereamiltopoc?token=${token}`);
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

  CheckSlotAvailabilityForReschedule(userID: number) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/checkslotavailabilityforreschedule?userID=${userID}`);
  }

  InviteInterviewersToMatchCandidateSlot(payload: {
    interviewScheduleID: number,
    candidateUserID: number,
    interviewerUserID: number,
    jobPostID: number,
    userID: number
  }) {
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

  rescheduleinterviewtoken(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/rescheduleinterviewtoken?token=${token}`)
  }

  isEighteenOrOlder(dobString: Date | string): boolean {
    const dob = new Date(dobString);
    const today = new Date();
    const age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    const dayDiff = today.getDate() - dob.getDate();

    // Check if the birthday has not occurred yet this year
    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
      return age - 1 >= 18;
    } else {
      return age >= 18;
    }
  }
  transform(time24: string): string {
    if (time24.includes('AM') || time24.includes('PM')) {
      return time24; // Return the input string as it is
    }
    const [hours, minutes] = time24.split(':');
    let hour = parseInt(hours, 10);
    const period = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12; // Handle midnight (0) as 12
    const time12 = `${hour}:${minutes} ${period}`;
    return time12;
  }

  convertToUTC(data: any) {

    let fo: any = JSON.parse(JSON.stringify(data))
    let finalData: any = []
    let convertedStartTime = this.convertToTargetTimeZone(this.transform(data?.startTimeString ? data?.startTimeString : data?.startTime))
    let convertedEndTime = this.convertToTargetTimeZone(this.transform(data?.endTimeString ? data?.endTimeString : data?.endTime))
    convertedStartTime = this.roundTime(convertedStartTime)
    convertedEndTime = this.roundTime(convertedEndTime)


    if (this.checkTime(convertedStartTime, convertedEndTime)) {
      let newFo: any = JSON.parse(JSON.stringify(fo))
      const dateTime = DateTime.fromISO(JSON.parse(JSON.stringify(data?.date)));
      fo.date = dateTime.plus({ days: 1 }).toUTC().toString();
      newFo.date = JSON.parse(JSON.stringify(data?.date))

      if (newFo?.startTimeString) {
        newFo.startTimeString = convertedStartTime
      } else {
        newFo.startTime = convertedStartTime
      }

      if (newFo?.endTimeString) {
        newFo.endTimeString = "12:00 AM"
      } else {
        newFo.endTime = "12:00 AM"
      }

      finalData.push(JSON.parse(JSON.stringify(newFo)))

      if (fo?.endTimeString) {
        fo.endTimeString = convertedEndTime
      } else {
        fo.endTime = convertedEndTime
      }

      if (fo?.startTimeString) {
        fo.startTimeString = "12:00 AM"
      } else {
        fo.startTime = "12:00 AM"
      }
      finalData.push(JSON.parse(JSON.stringify(fo)))

    } else {

      if (fo?.endTimeString) {
        fo.endTimeString = convertedEndTime
      } else {
        fo.startTime = convertedEndTime
      }

      if (fo?.startTimeString) {
        fo.startTimeString = convertedStartTime
      } else {
        fo.startTime = convertedStartTime
      }
      finalData.push(JSON.parse(JSON.stringify(fo)))
    }
    return finalData
  }


  convertToTargetTimeZone(time: string) {
    const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
    let timeUTC: any;
    for (const format of formats) {
      timeUTC = DateTime.fromFormat(time, format, { zone: 'UTC' });
      if (timeUTC.isValid) {
        break;
      }
    }
    if (!timeUTC.isValid) {
      return null;
    }
    let convertedTime = timeUTC.setZone(this.currentTiemZone).toFormat('h:mm a');
    return convertedTime;
  }

  checkTime(start: any, end: any) {
    if (end.trim() === '12:00 AM') {
      return false;
    }
    // Parse times using luxon
    // Note: 'HH:mm A' was used in legacy code, checking if inputs are 12hr or 24hr. 
    // Assuming 12hr based on 'A' and '12:00 AM' check.
    const startTime = DateTime.fromFormat(start, 'h:mm a');
    const endTime = DateTime.fromFormat(end, 'h:mm a');

    // Check if startTime is after endTime (spans midnight)
    // If invalid parsing, returns false or handles gracefully
    if (!startTime.isValid || !endTime.isValid) return false;

    // DateTime comparison
    const spansMidnight = startTime > endTime;

    return spansMidnight;
  }


  roundTime(time: string): string {
    let dt = DateTime.fromFormat(time, 'h:mm a');
    if (!dt.isValid) return time;

    const minute = dt.minute;
    const roundedMinute = Math.ceil(minute / 5) * 5;

    if (roundedMinute >= 60) {
      dt = dt.plus({ hours: 1 }).set({ minute: 0 });
    } else {
      dt = dt.set({ minute: roundedMinute });
    }
    return dt.toFormat('hh:mm a');
  }

  GetPreferredSlotsForReschedulePopup(jobPostID: number, candidateUserID: number, interviewerUserID: number, calledByCandidate: boolean) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/GetPreferredSlotsForReschedulePopup?jobPostID=${jobPostID}&candidateUserID=${candidateUserID}&interviewerUserID=${interviewerUserID}&calledByCandidate=${calledByCandidate}`)
  }

  SubmitPreferredSlotsForReschedulePopup(payload: any) {
    return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/SubmitPreferredSlotsForReschedulePopup`, payload)
  }

  IsInterviewCompleted(interviewScheduleID: number): boolean {
    this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/IsInterviewCompleted?interviewScheduleID=${interviewScheduleID}`).subscribe({
      next: (res: any) => {
        return res.data
      }, error: (err: Error) => {
        return false;
      }
    })
    return false;
  }

  updateCreditPoints() {
    let loginData: any = this.userService.getLoginData();
    this.GetCompanySubscriptionPlanDetails(loginData.companyID).subscribe({
      next: (res: any) => {
        this.creditPoints$.next(res.data.remainingPoints)
        this.creditBalance$.next({
          availableBalance: res.data.remainingPoints,
          usedBalance: Number(res.data.totalPoints) - Number(res.data.remainingPoints),
          userPointsInPercentage: ((Number(res.data.totalPoints) - Number(res.data.remainingPoints)) / res.data.totalPoints) * 100
        })
      }
    })
  }

  private static subscriptionPlanCache: Map<number, any> = new Map();
  private static subscriptionPlanLoading: Map<number, boolean> = new Map();

  GetCompanySubscriptionPlanDetails(companyID: number) {
    // Check cache first
    if (CommonService.subscriptionPlanCache.has(companyID)) {
      return new Observable(observer => {
        observer.next(CommonService.subscriptionPlanCache.get(companyID)!);
        observer.complete();
      });
    }

    // Check if already loading
    if (CommonService.subscriptionPlanLoading.get(companyID)) {
      return new Observable(observer => {
        // Wait for the existing call to complete
        const checkInterval = setInterval(() => {
          if (CommonService.subscriptionPlanCache.has(companyID)) {
            clearInterval(checkInterval);
            observer.next(CommonService.subscriptionPlanCache.get(companyID)!);
            observer.complete();
          }
        }, 100);
        // Timeout after 5 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          if (!CommonService.subscriptionPlanCache.has(companyID)) {
            observer.error('Timeout waiting for subscription plan data');
          }
        }, 5000);
      });
    }

    CommonService.subscriptionPlanLoading.set(companyID, true);
    return this.http.get(`${environment.aggBaseUrl}/Payment/GetCompanySubscriptionPlanDetails?companyID=${companyID}`).pipe(
      map((response: any) => {
        // Cache the result
        CommonService.subscriptionPlanCache.set(companyID, response);
        CommonService.subscriptionPlanLoading.set(companyID, false);
        return response;
      }),
      catchError(error => {
        CommonService.subscriptionPlanLoading.set(companyID, false);
        throw error;
      })
    );
  }

  getcompanypointlog(companyID: number) {
    return this.http.get(`${environment.aggBaseUrl}/Payment/getcompanypointlog?companyid=${companyID}`)
  }

  getbotquestions(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/getbotquestions?token=${token}`)
  }

  getcodingtestquestions(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/getcodingtestquestions?token=${token}`)
  }

  submitanswer(payload: any) {
    return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/submitanswer`, payload)
  }

  submitbotinterview(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/submitbotinterview?token=${token}`)
  }

  inviteinterviewerstomatchcandidateslottoken(token: string) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/inviteinterviewerstomatchcandidateslottoken?token=${token}`)
  }

  convertTimeToSeconds(timeString: any) {
    // Split the time string into hours, minutes, and seconds
    const [hours, minutes, seconds] = timeString.split(':');

    // Split seconds into its integer and fractional parts
    const [secondsInt, milliseconds] = seconds.split('.');

    // Convert hours and minutes to seconds, and add them up
    const hoursInSeconds = parseInt(hours, 10) * 3600;
    const minutesInSeconds = parseInt(minutes, 10) * 60;
    const secondsInSeconds = parseInt(secondsInt, 10);
    const millisecondsInSeconds = milliseconds ? parseFloat('0.' + milliseconds) : 0;

    // Total seconds
    const totalSeconds = hoursInSeconds + minutesInSeconds + secondsInSeconds + millisecondsInSeconds;

    return Math.round(totalSeconds);
  }

  getenquirycategory() {
    return this.http.get(`${environment.aggBaseUrl}/Admin/getenquirycategory`)
  }

  getservicechargeforinterview() {
    return this.http.get(`${environment.aggBaseUrl}/common/getservicechargeforinterview`)
  }

  getFiles(fileName: string) {
    return this.http.get(`${environment.aggBaseUrl}/Candidate/downloadfile?filePath=${fileName}`, { responseType: 'blob' })
  }

  getPaymentStatus(userID: number) {
    return this.http.get(`${environment.aggBaseUrl}/Common/ispaymentdoneforidverifcation?userID=${userID}`)
  }

  verifyIdVerificationPayment(payload: any) {
    return this.http.post(`${environment.aggBaseUrl}/Common/getplaidverificationlink`, payload)
  }

  getPlaidVerificationLink(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Common/getplaidverificationlink`, payload);
  }

  checkKYCVerification(userProfileID: number) {
    return this.http.get(`${environment.aggBaseUrl}/Common/checkKYCVerification?userProfileID=${userProfileID}`)
  }

  triggerRescheduleEmailToPoc(candidateEmail: string, jobPostID: number, candidateUserID: number, round: number, interviewScheduledID: number) {
    return this.http.get(`${environment.aggBaseUrl}/ScheduleInterview/triggerrescheduleeamiltopoc?email=${candidateEmail}&jobPostID=${jobPostID}&roundID=${round}&candidateUserID=${candidateUserID}&interviewScheduledID=${interviewScheduledID}`)
  }

  getInterviewDetails(interviewScheduleID: number | null) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/get?interviewScheduleID=${interviewScheduleID}`;
    return this.http.get<any>(url);
  }

  getMinimumCreditBalance(clientId: number): Observable<number> {
    const url = `${environment.aggBaseUrl}/Company/getminimumcreditbalance?clientId=${clientId}`;
    return this.http.get<{ data: number }>(url).pipe(map(res => res.data));
  }

  remindCompanyAdmin(companyID: number): Observable<any> {
    const requestDTO = { CompanyID: companyID };
    return this.http.post(`${environment.aggBaseUrl}/Company/sendlowbalancealertemail`, requestDTO);
  }

  uploadRcordingToS3(payload: any) {
    return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/uploadrcordingtoS3`, payload)
  }
  initiateMultipartUpload(fileName: string, interviewScheduledID: number) {
    return this.http.get<any>(`${environment.aggBaseUrl}/ScheduleInterview/initiate?fileName=${fileName}&interviewID=${interviewScheduledID}`)
  }

  getPresignedUrl(uploadId: string, key: string, partNumber: number) {
    return this.http.post<any>(`${environment.aggBaseUrl}/ScheduleInterview/presigned-url`, {
      uploadId,
      key,
      partNumber
    });
  }

  completeMultipartUpload(uploadId: string, key: string, parts: { PartNumber: number, ETag: string }[]) {
    console.log('🔄 CommonService: Initiating multipart upload completion...');
    console.log('📤 Request payload:', { uploadId, key, parts });
    console.log('🌐 API endpoint:', `${this.aggBaseUrl}/ScheduleInterview/complete`);

    // Validate input parameters
    if (!uploadId || !key || !parts || !Array.isArray(parts) || parts.length === 0) {
      console.error('❌ CommonService: Invalid parameters for multipart completion');
      console.error('Validation:', {
        uploadId: !!uploadId,
        key: !!key,
        parts: !!parts,
        isArray: Array.isArray(parts),
        partsLength: parts?.length || 0
      });
      throw new Error('Invalid parameters for multipart completion');
    }

    // Log parts details for debugging
    parts.forEach((part, index) => {
      console.log(`Part ${index}:`, {
        PartNumber: part.PartNumber,
        ETag: part.ETag,
        ETagLength: part.ETag?.length || 0,
        isValid: part && typeof part.PartNumber === 'number' && part.PartNumber > 0 && part.ETag && typeof part.ETag === 'string' && part.ETag.length > 0
      });
    });

    const payload = {
      uploadId,
      key,
      parts
    };

    console.log('📤 Final payload:', payload);

    return this.http.post<any>(`${this.aggBaseUrl}/ScheduleInterview/complete`, payload);
  }

  /**
   * Test the multipart completion API endpoint with different payload formats
   */
  testMultipartCompletionEndpoint(): Observable<any> {
    console.log('🧪 CommonService: Testing multipart completion endpoint...');

    const testPayloads = [
      {
        name: 'Standard format',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [{ PartNumber: 1, ETag: 'test-etag' }]
        }
      },
      {
        name: 'Alternative parts format',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [{ partNumber: 1, eTag: 'test-etag' }]
        }
      }
    ];

    // Return the first test payload for now
    const testPayload = testPayloads[0];
    console.log('🧪 Testing with payload:', testPayload);

    return this.http.post<any>(`${this.aggBaseUrl}/ScheduleInterview/complete`, testPayload.payload);
  }
  getMaintenanceBanner() {
    return this.http.post<{ isActive: boolean; data: any }>(`${environment.aggBaseUrl}/common/maintenance`, {});
  }
  getTermsAndConditions(types: string) {
    return this.http.get(`${environment.aggBaseUrl}/common/checkTNCVerification?types=${types}`)
  }
  getInterviewLinkToken(email: string, interviewId: string): Observable<any> {
    return this.http.get<any>(
      `${this.aggBaseUrl}/ScheduleInterview/getinterviewlink?email=${encodeURIComponent(email)}&interviewID=${interviewId}`
    );
  }
  getUserCreateCertificate(formData: FormData): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/common/UserCreateCertificate`, formData)
  }
  getUserCertificates(userId: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/common/getusercertificate?userID=${userId}`;
    return this.http.get<any>(url);
  }

  getJobSuggestions(searchParam: string): Observable<any> {
    return this.http.get(`${environment.aggBaseUrl}/Candidate/jobsuggestions?searchParam=${searchParam}`);
  }

  // Get skill verification results
  getSkillVerification(userID: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/Common/getskillverification?userID=${userID}`;
    return this.http.get<any>(url);
  }

  // Set skill verification results
  setSkillVerification(payload: { userID: number, skillName: string, skillScore: number, skillTestDate: string }): Observable<any> {
    const url = `${environment.aggBaseUrl}/Common/setskillverification`;
    return this.http.post<any>(url, payload);
  }

  setInterviewerRating(requestPayload: any): Observable<any> {
    const url = `${environment.apiUrl}/Common/setinterviewerrating`;
    return this.http.post<any>(url, requestPayload);
  }

  saveAppIntegration(payload: {
    ClientID: number;
    AppName: string;
    IsActive: boolean;
    CredentialToken: string;
  }): Observable<any> {
    const url = `${this.aggBaseUrl}/Common/saveappsintegration`;
    return this.http.post<any>(url, payload);
  }

  getAppIntegration(clientID: number): Observable<any> {
    const url = `${this.aggBaseUrl}/Common/getappsintegration?ClientID=${clientID}`;
    return this.http.get<any>(url);
  }

  getSkills(searchText?: string, limit: number = 20): Observable<any> {
    let url = `${this.aggBaseUrl}/Common/getskills`;
    if (searchText) {
      url += `?skillName=${encodeURIComponent(searchText)}`;
    } else {
      url += `?limit=${limit}`;
    }
    return this.http.get<any>(url);
  }

  notifyProfileImageUpdated(): void {
    this.profileImageUpdated$.next(true);
  }
}

export type ContactUsPost = Prettier<DataResponseType<ContactUsFormGroup>>
export type resetPasswordResponse = Prettier<DataResponseType<IResetPasswordForm>>
export type changePasswordResponse = Prettier<DataResponseType<IChangePasswordForm>>
export type forgotPasswordResponse = Prettier<DataResponseType<IForgotPasswordForm>>