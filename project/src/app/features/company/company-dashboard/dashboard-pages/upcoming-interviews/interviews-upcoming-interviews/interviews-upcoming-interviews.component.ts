import { Component, Input, OnInit, OnChanges, SimpleChanges, Inject, PLATFORM_ID } from '@angular/core';
import { Store } from '@ngrx/store';
import { Router } from '@angular/router';
import { combineLatest, filter, map } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { ICompany } from '../../../../../../core/interfaces/company';
import { selectCurrentCompany } from '../../../../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../../../../core/store/core.selectors';
import { PostJobService } from '../../../../job-post/post-job.service';
import { InterviewSchedule } from '../../../../models/company.model';
import { ConfirmationService, MessageService } from 'primeng/api';
import { InterviewerService } from '../../../../../interviewer/interviewer.service';
import { UserService } from '../../../../../../shared/services/user.service';
import { CommonService } from '../../../../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../../../../shared/services/loading-spinner.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CandidateService } from '../../../../../candidate/candidate.service';
import { AvailabilityService } from '../../../../../../shared/components/weekly-hours/weekly-hour.service';
interface ExtendedInterviewSchedule extends InterviewSchedule {
  localDateStr?: string;
  localStartTimeStr?: string;
  localEndTimeStr?: string;
  showJoinNow?: boolean;
  showReminder?: boolean;
  reminderText?: string;
  candidateName?: string;
  candidateIDDisplay?: string;
  interviewTypeText?: string;
  roundText?: string;
  interviewerName?: string;
  formattedDate?: string;
  formattedTime?: string;
}
@Component({
  selector: 'hb-interviews-upcoming-interviews',
  templateUrl: './interviews-upcoming-interviews.component.html',
  styleUrl: './interviews-upcoming-interviews.component.scss'
})
export class InterviewsUpcomingInterviewsComponent implements OnInit, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Input() isInterviewerContext: boolean = false;
  interviewData: ExtendedInterviewSchedule[] = [];
  loading = false;
  pageOffSet = 1;
  pageSize = 10;
  retryCount = 0;
  maxRetries = 3;
  openMenuIndex: number = -1;
  showResumeModal: boolean = false;
  pdfUrl: any = null;
  pdf: any = null;
  resumeBlob: Blob | null = null;
  resumeFileType: string = '';
  candidateName: string = '';
  constructor(
    private postJobService: PostJobService,
    private store: Store,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private confirmationService: ConfirmationService,
    private interviewService: InterviewerService,
    private userService: UserService,
    private commonService: CommonService,
    private toastService: MessageService,
    private loader: LoadingSpinnerService,
    private sanitizer: DomSanitizer,
    private candidateService: CandidateService,
    private availabilityService: AvailabilityService
  ) { }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes[ 'dateFilterParams' ] || changes[ 'selectedUser' ]) {
      this.loadInterviews();
    }
  }
  loadInterviews(): void {
    this.loading = true;
    if (this.isInterviewerContext) {
      this.store.select(selectLoggedInUser).subscribe(user => {
        const userToUse = user || this.selectedUser;
        if (userToUse) {
          this.retryCount = 0;
          this.loadInterviewerInterviews(userToUse);
        } else {
          const loginData = localStorage.getItem('loginData');
          if (loginData) {
            try {
              const parsedLoginData = JSON.parse(loginData);
              const userFromStorage = parsedLoginData.user;
              if (userFromStorage) {
                this.retryCount = 0;
                this.loadInterviewerInterviews(userFromStorage);
                return;
              }
            } catch (e) {
            }
          }
          if (this.retryCount < this.maxRetries) {
            this.retryCount++;
            setTimeout(() => {
              this.loadInterviews();
            }, 1000);
          } else {
            this.loading = false;
          }
        }
      });
    } else {
      combineLatest([
        this.store.select(selectLoggedInUser),
        this.store.select(selectCurrentCompany)
      ])
        .pipe(
          filter(([ user, company ]) => !!user && !!company),
          map(([ user, company ]) => ({ user, company }))
        )
        .subscribe(({ user, company }) => {
          this.loadCompanyInterviews(user, company);
        });
    }
  }
  loadInterviewerInterviews(user: any): void {
    const today = new Date();
    const minDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
    const minDateString = minDate.toISOString();
    const maxDate = new Date(today);
    maxDate.setMonth(today.getMonth() + 1);
    maxDate.setDate(maxDate.getDate() - 1);
    maxDate.setHours(23, 59, 59, 999);
    const maxDateString = maxDate.toISOString();
    const payload = {
      IsSpecialRound: false,
      bulkAction: '',
      candidateId: null,
      companyID: null,
      interviewRound: [],
      interviewStatus: [ 'InterviewScheduled' ],
      interviewType: [],
      isJobSeekerProfileTab: false,
      isNoAccess: false,
      jobPostID: null,
      minDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.startDate : minDateString,
      maxDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.endDate : maxDateString,
      pageOffSet: this.pageOffSet,
      pageSize: 1000,
      searchParameter: '',
      sortBy: false,
      userID: this.selectedUser?.userID || user?.userID || 0,
    };
    this.postJobService.getInterviews(payload).subscribe({
      next: (res) => {
        this.processInterviewResponse(res);
      },
      error: (err) => {
        this.interviewData = [];
        this.loading = false;
      }
    });
  }
  loadCompanyInterviews(user: any, company: any): void {
    const today = new Date();
    const minDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
    const minDateString = minDate.toISOString();
    const maxDate = new Date(today);
    maxDate.setMonth(today.getMonth() + 1);
    maxDate.setDate(maxDate.getDate() - 1);
    maxDate.setHours(23, 59, 59, 999);
    const maxDateString = maxDate.toISOString();
    const payload = {
      IsSpecialRound: false,
      bulkAction: '',
      candidateId: null,
      companyID: (company as ICompany).companyID,
      interviewRound: [],
      interviewStatus: [ 'InterviewScheduled' ],
      interviewType: [],
      isJobSeekerProfileTab: false,
      isNoAccess: false,
      jobPostID: null,
      minDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.startDate : minDateString,
      maxDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.endDate : maxDateString,
      pageOffSet: this.pageOffSet,
      pageSize: 1000,
      searchParameter: '',
      sortBy: false,
      userID: this.selectedUser?.userID || user?.userID || 0,
    };
    this.postJobService.getinterviewsforcompany(payload).subscribe({
      next: (res) => {
        this.processInterviewResponse(res);
      },
      error: (err) => {
        this.interviewData = [];
        this.loading = false;
      }
    });
  }
  processInterviewResponse(res: any): void {
    let interviewData = [];
    if (this.isInterviewerContext) {
      if (res?.success && res?.data) {
        interviewData = Array.isArray(res.data) ? res.data : (res.data.interviewSearchData || []);
      }
    } else {
      if (res?.success && res?.data?.interviewSearchData) {
        interviewData = res.data.interviewSearchData;
      }
    }
    if (interviewData && interviewData.length > 0) {
      const sortedInterviews = interviewData.sort((a: any, b: any) => {
        const parseInterviewDateTime = (interview: any) => {
          const dateStr = interview.inteviewDate;
          const timeStr = interview.startTime;
          let hour, minute;
          if (timeStr.includes('AM') || timeStr.includes('PM')) {
            const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
            if (match) {
              hour = parseInt(match[ 1 ], 10);
              const period = match[ 3 ].toUpperCase();
              minute = parseInt(match[ 2 ], 10);
              if (period === 'PM' && hour !== 12) hour += 12;
              if (period === 'AM' && hour === 12) hour = 0;
            }
          } else {
            const match = timeStr.match(/(\d+):(\d+)/);
            if (match) {
              hour = parseInt(match[ 1 ], 10);
              minute = parseInt(match[ 2 ], 10);
            }
          }
          const date = new Date(dateStr);
          date.setHours(hour || 0, minute || 0, 0, 0);
          return date;
        };
        const dateA = parseInterviewDateTime(a);
        const dateB = parseInterviewDateTime(b);
        return dateA.getTime() - dateB.getTime();
      });
      const processedInterviews = sortedInterviews.slice(0, 10).map((interview: any) => {
        const status = this.getInterviewStatus(interview);
        const localDateTime = this.convertToLocalDateTime(interview.inteviewDate, interview.startTime, interview.endTime);
        let utcTime = this.availabilityService.convertToUtc({ date: interview.inteviewDate, time: interview.startTime });
        let formattedTime = utcTime?.time || this.convertTo24HourFormat(interview.startTime);
        return {
          ...interview,
          ...status,
          localDateStr: localDateTime.localDateStr,
          localStartTimeStr: localDateTime.localStartTimeStr,
          localEndTimeStr: localDateTime.localEndTimeStr,
          candidateName: interview.candidate || 'N/A',
          candidateIDDisplay: `#${interview.candidateID || interview.interviewScheduleID}`,
          interviewTypeText: this.getInterviewTypeText(interview.interviewType),
          roundText: this.getRoundText(interview.currentRound),
          interviewerName: interview.interviewer || 'N/A',
          formattedDate: this.formatDate(interview.inteviewDate),
          formattedTime: formattedTime
        };
      });
      this.interviewData = processedInterviews.sort((a: any, b: any) => {
        const dateA = new Date(a.inteviewDate + ' ' + a.startTime);
        const dateB = new Date(b.inteviewDate + ' ' + b.startTime);
        return dateA.getTime() - dateB.getTime();
      });
    } else {
      this.interviewData = [];
    }
    this.loading = false;
  }
  candidateAppliedClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=1&jobPosCode=${data?.jobPostCode}`);
  }
  interviewScheduledClick(data: any) {
    this.redirectToInterview(data);
  }
  redirectToInterview(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=2`);
  }
  shortListedClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=0`);
  }
  redirectToInterviewer(interview: any) {
    if (interview?.interviewerID && interview.interviewerID !== 0) {
      this.router.navigateByUrl(`company/interviewer-profile/${interview.interviewerID}`);
    } else {
      console.warn('Invalid or missing interviewerID');
    }
  }
  viewResume(interview: any) {
    this.openMenuIndex = -1;
    const candidateID = interview?.candidateID || interview?.candidateUserID || interview?.userID;
    if (candidateID) {
      this.candidateName = interview.candidateName || interview.candidate || 'Candidate';
      this.showResumeModal = true;
      this.loadCandidateResume(candidateID);
    } else {
      console.warn('Invalid or missing candidateID', interview);
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Invalid or missing candidate ID',
        life: 3000
      });
    }
  }
  loadCandidateResume(candidateID: number) {
    this.loader.showLoading();
    this.candidateService.getCandidateDataById(candidateID).subscribe({
      next: (candidatePayload: any) => {
        this.pdfUrl = candidatePayload.data?.user?.resume;
        if (this.pdfUrl) {
          this.loadResume();
        } else {
          this.loader.hideLoading();
          this.toastService.add({
            severity: 'warn',
            summary: 'No Resume',
            detail: 'No resume available for this candidate',
            life: 3000
          });
        }
      },
      error: (err: any) => {
        this.loader.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load candidate data',
          life: 3000
        });
      }
    });
  }
  loadResume() {
    if (!this.pdfUrl) {
      this.loader.hideLoading();
      return;
    }
    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        this.resumeBlob = res;
        this.resumeFileType = this.getFileTypeFromBlob(res);
        const url = URL.createObjectURL(res);
        this.pdf = url;
        this.loader.hideLoading();
      },
      error: (err: Error) => {
        this.loader.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to load resume.',
          life: 3000
        });
      }
    });
  }
  getSafePdfUrl(): SafeResourceUrl {
    if (this.pdf) {
      return this.sanitizer.bypassSecurityTrustResourceUrl(this.pdf);
    }
    return '';
  }
  getFileTypeFromBlob(blob: Blob): string {
    const mimeType = blob.type;
    if (mimeType.includes('pdf')) return 'pdf';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'doc';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'xls';
    return 'unknown';
  }
  hasResume(): boolean {
    return !!this.pdfUrl;
  }
  isResumeLoaded(): boolean {
    return !!this.pdf;
  }
  downloadDocument() {
    if (typeof document !== 'undefined' && this.pdf) {
      const link = document.createElement('a');
      link.href = this.pdf;
      link.download = this.getFileNameFromUrl(this.pdf);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
  getFileNameFromUrl(url: string): string {
    return url.split('/').pop() || 'resume.pdf';
  }
  closeResumeModal() {
    if (this.pdf) {
      URL.revokeObjectURL(this.pdf);
    }
    this.showResumeModal = false;
    this.pdfUrl = null;
    this.pdf = null;
    this.resumeBlob = null;
    this.resumeFileType = '';
    this.candidateName = '';
  }
  onViewAll() {
    if (this.isInterviewerContext) {
      this.router.navigateByUrl('/interviewer/interviews?activeTab=scheduled');
    } else {
      this.router.navigateByUrl('/company/interviews');
    }
  }
  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();
    return `${month} ${day}, ${year}`;
  }
  formatTime(timeString: string): string {
    if (!timeString) return '';
    const match = timeString.match(/(\d+):(\d+)/);
    if (match) {
      let hour = parseInt(match[ 1 ], 10);
      const minute = parseInt(match[ 2 ], 10);
      const period = hour >= 12 ? 'PM' : 'AM';
      if (hour > 12) hour -= 12;
      if (hour === 0) hour = 12;
      return `${hour}:${minute.toString().padStart(2, '0')} ${period}`;
    }
    return timeString;
  }
  convertTo24HourFormat(timeString: string): string {
    if (!timeString) return '';
    const match24 = timeString.match(/^(\d{1,2}):(\d{2})$/);
    if (match24 && !timeString.includes('AM') && !timeString.includes('PM')) {
      const hour = parseInt(match24[ 1 ], 10);
      const minute = match24[ 2 ];
      return `${hour.toString().padStart(2, '0')}:${minute}`;
    }
    const match12 = timeString.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (match12) {
      let hour = parseInt(match12[ 1 ], 10);
      const minute = match12[ 2 ];
      const period = match12[ 3 ].toUpperCase();
      if (period === 'PM' && hour !== 12) hour += 12;
      if (period === 'AM' && hour === 12) hour = 0;
      return `${hour.toString().padStart(2, '0')}:${minute}`;
    }
    return timeString;
  }
  getInterviewTypeText(interviewType: number): string {
    switch (interviewType) {
      case 1: return 'E-bot';
      case 2: return 'Virtual';
      case 3: return 'In-Person';
      case 4: return 'Coding Test';
      default: return '';
    }
  }
  getRoundText(currentRound: number): string {
    switch (currentRound) {
      case 1: return 'First';
      case 2: return 'Second';
      case 3: return 'Third';
      case 4: return 'Final';
      default: return 'First';
    }
  }
  getInterviewStatus(interview: any) {
    const interviewDateUtc = new Date(interview.inteviewDate);
    const parseTime = (timeStr: string) => {
      if (!timeStr) return null;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return null;
      let hour = parseInt(match[ 1 ], 10);
      let minute = parseInt(match[ 2 ], 10);
      const period = match[ 3 ];
      if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
      if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;
      return { hour, minute };
    };
    const start = parseTime(interview.startTime);
    const end = parseTime(interview.endTime);
    let startUtc = new Date(interviewDateUtc);
    let endUtc = new Date(interviewDateUtc);
    if (start) startUtc.setUTCHours(start.hour, start.minute, 0, 0);
    if (end) endUtc.setUTCHours(end.hour, end.minute, 0, 0);
    const startLocal = new Date(startUtc.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const endLocal = new Date(endUtc.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const nowLocal = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const msToStart = startLocal.getTime() - nowLocal.getTime();
    const msToEnd = endLocal.getTime() - nowLocal.getTime();
    const showJoinNow = !!interview.joinLink && msToEnd > 0;
    const showReminder = !!interview.joinLink && msToStart > 0 && msToStart <= 24 * 60 * 60 * 1000;
    let reminderText = '';
    if (showReminder) {
      const totalMinutes = Math.ceil(msToStart / 60000);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      if (hours > 0 && minutes > 0) {
        reminderText = `Starts in ${hours}h ${minutes}m`;
      } else if (hours > 0) {
        reminderText = `Starts in ${hours} hour${hours !== 1 ? 's' : ''}`;
      } else {
        reminderText = `Starts in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
      }
    }
    return { showJoinNow, showReminder, reminderText };
  }
  convertToLocalDateTime(dateStr: string, startTimeStr: string, endTimeStr: string) {
    const dateUtc = new Date(dateStr);
    const parseTime = (timeStr: string) => {
      const is24Hour = !timeStr?.match(/(AM|PM)/i);
      if (is24Hour) {
        const match = timeStr?.match(/(\d+):(\d+)/);
        if (match) {
          return {
            hour: parseInt(match[ 1 ], 10),
            minute: parseInt(match[ 2 ], 10)
          };
        }
      } else {
        const match = timeStr?.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (match) {
          let hour = parseInt(match[ 1 ], 10);
          const minute = parseInt(match[ 2 ], 10);
          const period = match[ 3 ];
          if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
          if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;
          return { hour, minute };
        }
      }
      return { hour: 0, minute: 0 };
    };
    const start = parseTime(startTimeStr);
    const end = parseTime(endTimeStr);
    const utcStart = new Date(dateUtc);
    const utcEnd = new Date(dateUtc);
    utcStart.setUTCHours(start.hour, start.minute, 0, 0);
    utcEnd.setUTCHours(end.hour, end.minute, 0, 0);
    const localStart = new Date(utcStart.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const localEnd = new Date(utcEnd.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const localDateStr = localStart.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const localStartTimeStr = localStart.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const localEndTimeStr = localEnd.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    return { localDateStr, localStartTimeStr, localEndTimeStr };
  }
  ngOnInit(): void {
    this.loadInterviews();
  }
  toggleMenu(index: number): void {
    this.openMenuIndex = this.openMenuIndex === index ? -1 : index;
  }
  onViewInterview(interviewData: ExtendedInterviewSchedule): void {
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: { login: 'interviewer' } });
  }
  onCancelInterview(interviewData: ExtendedInterviewSchedule): void {
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
      return;
    }
    if (this.commonService.IsInterviewCompleted(interviewData.interviewScheduleID)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Cancel Interview',
        detail: 'The interview has already been completed and cannot be canceled.'
      });
      return;
    }
    this.selectedInterview = interviewData;
    this.showReasonForCancelPopup = true;
  }
  rescheduleInterview(interviewData: ExtendedInterviewSchedule): void {
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.resheduleCount >= 2 || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
      return;
    }
    if (this.commonService.IsInterviewCompleted(interviewData.interviewScheduleID)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Reschedule Interview',
        detail: 'The interview has already been completed and cannot be rescheduled.'
      });
      return;
    }
    this.confirmationService.confirm({
      message: 'Are you sure you want to reschedule this interview?',
      header: 'Confirmation',
      icon: 'pi pi-info-circle',
      accept: () => {
        this.commonService.CheckSlotAvailabilityForReschedule(interviewData.candidateID).subscribe({
          next: (res: any) => {
            if (res.data) {
              this.commonService.GetPreferredSlotsForReschedulePopup(interviewData.jobPostID, interviewData.candidateID, interviewData.interviewerID, false).subscribe({
                next: (res: any) => {
                  if (res.success) {
                    this.slotSelectionPopup = true;
                    this.slotData = res.data;
                    this.selectedInterview = interviewData;
                  }
                }, error: (err: Error) => {
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error - Reschedule Interview',
                    detail: this.userService.getErrorMassage()
                  })
                }
              })
            } else {
              let data = {
                interviewScheduleID: interviewData.interviewScheduleID,
                candidateUserID: interviewData.candidateID,
                interviewerUserID: interviewData.interviewerID,
                jobPostID: interviewData.jobPostID,
                userID: this.loginData?.userID || this.selectedUser?.userID,
              }
              this.commonService.InviteInterviewersToMatchCandidateSlot(data).subscribe({
                next: (res: any) => {
                  if (res.success) {
                    this.loadInterviews()
                    this.toastService.add({
                      severity: 'success',
                      summary: 'Success - Reschedule Interview',
                      detail: res?.message
                    })
                  }
                }, error: (err: any) => {
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error - Reschedule Interview',
                    detail: this.userService.getErrorMassage()
                  })
                }
              })
            }
          }, error: (err: Error) => {
            this.loader.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error - Reschedule Interview',
              detail: this.userService.getErrorMassage()
            });
          }
        })
      },
      reject: () => {
      }
    })
  }
  showReasonForCancelPopup: boolean = false;
  reasonForCancel: string = '';
  isInvalidCancelReason: boolean = true;
  slotSelectionPopup: boolean = false;
  slotData: any;
  loginData: any;
  selectedInterview: ExtendedInterviewSchedule | null = null;
  closesReasonForCancelPopup(): void {
    this.showReasonForCancelPopup = false;
  }
  validateReasonForCancelInput(): void {
    this.isInvalidCancelReason = !this.reasonForCancel.trim();
  }
  addReasonForCancelAndSubmit(): void {
    if (!this.selectedInterview) {
      return;
    }
    this.loader.showLoading();
    let payload = {
      interviewScheduleID: this.selectedInterview.interviewScheduleID,
      userID: this.loginData?.user?.userID || this.selectedUser?.userID,
      candidateUserID: this.selectedInterview.candidateID,
      interviewerUserID: this.selectedInterview.interviewerID,
      jobPostID: this.selectedInterview.jobPostID,
      CancellationReason: this.reasonForCancel,
    }
    this.interviewService.cancelbyinterviewer(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loader.hideLoading();
          this.showReasonForCancelPopup = false;
          this.loadInterviews()
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Cancel Interview',
            detail: 'Interview cancelled successfully!'
          });
        }
      }, error: (err: any) => {
        this.loader.hideLoading();
        this.showReasonForCancelPopup = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Cancel Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }
  closePopup(): void {
    this.slotSelectionPopup = false;
  }
  showLoading(event: any): void {
    if (event) {
      this.loader.showLoading();
    } else {
      this.loadInterviews();
      this.loader.hideLoading();
    }
  }
  joinInterview(interview: ExtendedInterviewSchedule): void {
    if (interview.joinLink && isPlatformBrowser(this.platformId)) {
      window.open(interview.joinLink, '_blank', 'noopener,noreferrer');
    }
  }
}