import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { InterviewerService } from '../interviewer.service';
import dayGridPlugin from '@fullcalendar/daygrid';
import { CalendarOptions } from '@fullcalendar/core';
import { Store, select } from '@ngrx/store';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { UserService } from '../../../shared/services/user.service';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { OverlayPanel } from 'primeng/overlaypanel';
import { RRule, RRuleSet } from 'rrule';
import moment from 'moment';
import { MessageService } from 'primeng/api';
import { CandidateService } from '../../candidate/candidate.service';
import { CommonService } from '../../../shared/services/common.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { FreelancerInterviewService } from '../../superadmin/services/freelancer-interview.service';

@Component({
  selector: 'hb-interviewer-dashboard',
  templateUrl: './interviewer-dashboard.component.html',
  styleUrl: './interviewer-dashboard.component.scss'
})
export class InterviewerDashboardComponent implements OnInit {
  @ViewChild("op") poverlayPanel !: OverlayPanel;
  availabilityDates = [ '2024-06-24', '2024-06-20' ];
  scheduleDates = [ '2024-06-27', '2024-06-22' ];
  images = {
    oi: `/assets/app-images/oi-2.png`,
    pi: `/assets/app-images/pi.png`,
    invitecollegue: `/assets/app-images/invite-colleague.png`,
    iapplication: `/assets/app-images/interview-application.png`,
    ischedule: `/assets/app-images/interview-schedule.png`,
    icompleted: `/assets/app-images/interview-completed.png`,
    icancel: `/assets/app-images/interview-cancel.png`,
    iyettobe: `/assets/app-images/yts.png`,
  }
  loginData: any
  currentUser$: Observable<ICurrentUser | null>;
  selectedDateCalendar: Date = new Date();
  selectedDate: any = new Date()
  userID!: number
  filterDate: string = 'Last 30 days'
  startDate: Date | '' = '';
  endDate: Date | '' = '';

  dayMap: any = {
    'Sunday': RRule.SU,
    'Monday': RRule.MO,
    'Tuesday': RRule.TU,
    'Wednesday': RRule.WE,
    'Thursday': RRule.TH,
    'Friday': RRule.FR,
    'Saturday': RRule.SA
  };

  upcomingInterview: any[] = [];
  interviewList: any[] = [];

  interviewDataSummary: any

  displayedMonth: number = this.selectedDateCalendar.getMonth();
  displayedYear: number = this.selectedDateCalendar.getFullYear();
  candidateAvailability: any;
  filterCandidateAvailability: any;


  selectedUser: any = null;
  dateFilterParams: any = null;
  dateFilterOptions = [
    { label: 'All time', value: 'all_time' },
    { label: 'This month', value: 'this_month' },
    { label: 'Last 3 months', value: 'last_3_months' },
    { label: 'Last 6 months', value: 'last_6_months' },
    { label: 'This year', value: 'this_year' },
    { label: 'Last year', value: 'last_year' }
  ];
  selectedDateFilter: string = 'all_time';

  interviewCardData = {
    FinalSelection: 0,
    Cancelled: 0,
    InterviewScheduled: 0,
    InterviewCompleted: 0,
    ReviewPending: 0,
    Rejected: 0,
  }

  availableBalance: number = 0;
  ebotScreeningStatus: 'completed' | 'pending' | 'scheduled' | 'failed' | null = null;
  ebotScreeningMessage: string = '';
  ebotInterviewToken: string | null = null;

  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userServuce: UserService,
    private toastService: MessageService,
    private candidateService: CandidateService,
    private loadingService: LoadingSpinnerService,
    private interviewerService: InterviewerService,
    private cdr: ChangeDetectorRef,
    private commonService: CommonService,
    private availabilityService: AvailabilityService,
    private freelancerInterviewService: FreelancerInterviewService
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.loginData = this.userServuce.getLoginData()
  }

  ngAfterViewInit(): void {
    this.cdr.detectChanges();
    const currDate = new Date();
    this.displayedMonth = currDate.getMonth() + 1;
    this.displayedYear = currDate.getFullYear();
    this.highlightDates();
  }

  ngAfterViewChecked() {
    this.cdr.detectChanges();
    this.highlightDates();
  }

  ngOnInit(): void {
    this.userID = this.loginData?.user?.userID || this.loginData?.userID || 0;

    this.currentUser$.subscribe(user => {
      if (user) {
        this.selectedUser = user;
        this.userID = user.userID || 0;
        this.loadEbotScreeningStatus(this.userID);
      }
    });

    if (this.userID) {
      this.getDashboardData();
      this.getAvailableBalance();
      this.loadEbotScreeningStatus(this.userID);
      this.candidateService.getCandidateAvailability(this.userID).subscribe((res) => {
        this.candidateAvailability = res;
        this.loadingService.hideLoading();
        this.filterCandidateAvailability = this.filteroutAvalibility(this.candidateAvailability);
        this.filteroutEventToCalendarDate(this.filterCandidateAvailability)

      },
        (err) => {
          this.loadingService.hideLoading();
          if (typeof sessionStorage != 'undefined') {
            let error: any = sessionStorage.getItem('errorMassage')
            this.toastService.add({
              severity: 'error',
              summary: 'Error uploading photo',
              detail: error,
              life: 3000
            });
          }
          return
        })
    } else {
      this.loadingService.hideLoading();
    }
  }
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [ dayGridPlugin ]
  };

  onChangeEndDate(e: any) {
    this.selectedDate = e
    let dateFullYear = new Date(this.selectedDate).getFullYear();
    let dateFullMonth = new Date(this.selectedDate).getMonth() + 1;
    this.router.navigateByUrl(`interviewer/set-availability?type=calendar&month=${dateFullMonth}&year=${dateFullYear}`)
  }


  getInterviewerDashboard(startDate?: Date | null, endDate?: Date | null) {
    this.loadingService.showLoading();
    this.interviewerService.getinterviewdashboardinterviewsection(this.userID || this.loginData?.userID, startDate || '', endDate || '').subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.interviewList = res.data.externalInterviewerTodayList;
          this.upcomingInterview = res.data.upcommingInterviewList;
          this.upcomingInterview.forEach(x => {
            let utcTime = this.availabilityService.convertToUtc({ date: x?.inteviewDate, time: x?.startTime })
            x.localDate = utcTime.date
            x.localTime = utcTime.time

            if (x?.profilePhoto) {
              this.commonService.getFiles(x.profilePhoto).subscribe({
                next: (res: Blob) => {
                  const url = URL.createObjectURL(res);
                  const img = new Image();
                  img.src = url;
                  img.onload = () => {
                    x[ 'profileLink' ] = url
                  }

                  img.onerror = () => {
                    URL.revokeObjectURL(url);
                    const nameParts = x?.jobSeekerName.trim().split(' ');
                    const firstInitial = nameParts[ 0 ][ 0 ];
                    const lastInitial = nameParts[ nameParts.length - 1 ][ 0 ];
                    x[ 'profileInitials' ] = (firstInitial + lastInitial).toUpperCase();
                  }
                },
                error: (err) => {
                  const nameParts = x?.jobSeekerName.trim().split(' ');
                  const firstInitial = nameParts[ 0 ][ 0 ];
                  const lastInitial = nameParts[ nameParts.length - 1 ][ 0 ];
                  x[ 'profileInitials' ] = (firstInitial + lastInitial).toUpperCase();
                }
              })
            } else {
              const nameParts = x?.jobSeekerName.trim().split(' ');
              const firstInitial = nameParts[ 0 ][ 0 ];
              const lastInitial = nameParts[ nameParts.length - 1 ][ 0 ];
              x[ 'profileInitials' ] = (firstInitial + lastInitial).toUpperCase();
            }
          })
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    })
  }

  getInterviewData(type: string) {
    return this.interviewDataSummary?.interviewsDataSummaryDTOs.find((data: any) => data.status.toLowerCase() === type.toLowerCase())?.count || 0
  }

  getInterviewStatus(type: string): string {
    if (type.toLowerCase() === 'interviewscheduled') {
      return 'Scheduled'
    } else if (type.toLowerCase() === 'interviewcompleted') {
      return 'Completed'
    } else if (type.toLowerCase() === 'cancelled') {
      return 'Cancelled'
    } else return ''
  }

  onChangeSelectDate(event: any) {
    const minDate: Date = new Date();
    if (event.value === 'Last 7 days') {
      minDate.setDate(minDate.getDate() - 7);
    } else if (event.value === 'Last 30 days') {
      minDate.setDate(minDate.getDate() - 30);
    } else if (event.value === 'Last 3 months') {
      minDate.setMonth(minDate.getMonth() - 3);
    } else if (event.value === 'Last 6 months') {
      minDate.setMonth(minDate.getMonth() - 6);
    } else if (event.value === 'Last 12 months') {
      minDate.setFullYear(minDate.getFullYear() - 1);
    }
    this.getDashboardSummary(minDate);
    this.getInterviewerDashboard(minDate);
  }

  onCardClick(type: string) {
    if (type === 'schedule') {
      this.router.navigate([ `/interviewer/interviews` ], {
        queryParams: {
          interviewStatus: 'InterviewScheduled',
        },
      })
    } else if (type === 'completed') {
      this.router.navigate([ `/interviewer/interviews` ], {
        queryParams: {
          interviewStatus: 'InterviewCompleted',
        },
      })
    } else if (type === 'pending') {
      this.router.navigate([ `/interviewer/interviews` ], {
        queryParams: {
          interviewStatus: 'FeedbackRemaining',
        },
      })
    } else if (type === 'cancelled') {
      this.router.navigate([ `/interviewer/interviews` ], {
        queryParams: {
          interviewStatus: 'Cancelled',
        },
      })
    }
  }

  onTodayInterviewClick(interviewData: any) {
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: { login: 'interviewer' } })
  }

  onUpcomingInterviewClick(interviewData: any) {
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: { login: 'interviewer' } })
  }

  applyFilter() {
    this.getDashboardSummary(this.startDate || null, this.endDate || null);
    this.getInterviewerDashboard(this.startDate || null, this.endDate || null);
    this.poverlayPanel.hide();
  }

  clearFilter() {
    this.startDate = '';
    this.endDate = '';
    this.getDashboardData();
    this.poverlayPanel.hide();
  }

  highlightDates() {
    if (typeof document !== 'undefined') {
      const allDates = document.querySelectorAll('.p-datepicker td span:not(.p-datepicker-other-month)');
      allDates.forEach(dateElement => {
        const dateString = dateElement?.textContent?.trim();
        if (dateString) {
          const day = parseInt(dateString, 10);

          const cellDate = new Date(this.displayedYear, this.displayedMonth - 1, day);
          const formattedDate = this.formatDate(cellDate);
          dateElement.classList.remove('available-date', 'scheduled-date', 'not-available-date');
          if (this.availabilityDates.includes(formattedDate)) {
            dateElement.classList.add('available-date');
          } else if (this.scheduleDates.includes(formattedDate)) {
            dateElement.classList.add('scheduled-date');
          }
        }
      });
    }
  }

  onMonthChange(event: any) {
    this.displayedMonth = event.month;
    this.displayedYear = event.year;
    this.filterCandidateAvailability = this.filteroutAvalibility(this.candidateAvailability, new Date(`${this.displayedYear}-${this.displayedMonth}-15`));
    this.filteroutEventToCalendarDate(this.filterCandidateAvailability)
    this.highlightDates();
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = ('0' + (date.getMonth() + 1)).slice(-2);
    const day = ('0' + date.getDate()).slice(-2);
    return `${year}-${month}-${day}`;
  }

  filteroutAvalibility(data: any, month?: any) {
    let initialAvailibilityData: any = data.data;
    let currentMonth = month ? month : Date.now()

    const startOfMonth = moment(new Date(currentMonth)).startOf('month').format('YYYY-MM-DD hh:mm');
    const endOfMonth = moment(new Date(currentMonth)).endOf('month').format('YYYY-MM-DD hh:mm');

    const rangeStartUTC = new Date(new Date(startOfMonth).toISOString());
    const rangeEndUTC = new Date(new Date(endOfMonth).toISOString());
    let availibilityRange: any = [];

    initialAvailibilityData?.userAvailabilityDayTime.forEach((avail: any) => {
      let ruleDay = this.dayMap[ avail.day ];
      const rruleset = new RRuleSet();

      rruleset.rrule(new RRule({
        freq: RRule.WEEKLY,
        byweekday: [ ruleDay ],
        dtstart: new Date(Date.UTC(
          new Date(startOfMonth).getFullYear(),
          new Date(startOfMonth).getMonth(),
          new Date(startOfMonth).getDate()
        )),
        until: new Date(Date.UTC(
          new Date(endOfMonth).getFullYear(),
          new Date(endOfMonth).getMonth(),
          new Date(endOfMonth).getDate(),
          23, 59, 59
        ))
      }));

      initialAvailibilityData.userAvailabilityDateTime.forEach((dateAvailability: any) => {
        const exdate = new Date(dateAvailability.date);
        rruleset.exdate(new Date(Date.UTC(
          exdate.getFullYear(),
          exdate.getMonth(),
          exdate.getDate(),
          0, 0, 0
        )));
      });

      data.data12.forEach((data: any) => {
        if (data.availabilityTimeDTO.length == 1) {
          const exdate = new Date(data.date);
          rruleset.exdate(new Date(Date.UTC(
            exdate.getFullYear(),
            exdate.getMonth(),
            exdate.getDate(),
            0, 0, 0
          )));
        }
      });

      let weekDaysDateList: any = rruleset.all();
      weekDaysDateList = weekDaysDateList.map((weekDay: any) => {
        let fo = <any>{};
        const date = new Date(weekDay);
        const isoString = date.toISOString();
        fo.date = isoString;
        fo.availabilityTimeDTO = avail.availabilityTimeDTO;
        return fo;
      });

      availibilityRange.push(...weekDaysDateList);
    });

    initialAvailibilityData.userAvailabilityDateTime.forEach((data: any) => {
      const itemDate = new Date(data.date);
      if (itemDate >= rangeStartUTC && itemDate <= rangeEndUTC) {
        availibilityRange.push(data);
      }
    });

    availibilityRange = availibilityRange.sort((a: any, b: any) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateA - dateB;
    });

    return availibilityRange;

  }

  filteroutEventToCalendarDate(data: any) {
    let temp = JSON.parse(JSON.stringify(data))
    this.availabilityDates = []
    this.scheduleDates = []

    temp.forEach((e: any) => {
      if (e?.availabilityTimeDTO.length > 0) {
        let isInterviewScheduledcount = 0
        e.availabilityTimeDTO.forEach((innerData: any) => {
          if (innerData?.isInterviewScheduled) {
            isInterviewScheduledcount++
          }
        })

        if (isInterviewScheduledcount > 0) {
          this.scheduleDates.push(e?.date.split('T')[ 0 ])
        } else {
          this.availabilityDates.push(e?.date.split('T')[ 0 ])
        }
      }
    })

  }

  onFilter(e: any) {
    this.poverlayPanel.toggle(e);
  }


  onDateFilterChange(value: string): void {
    this.selectedDateFilter = value;
    this.updateDateFilterParams();
    this.getDashboardData();
  }

  updateDateFilterParams(): void {
    const now = new Date();
    let startDate: Date | null = null;
    let endDate: Date | null = null;

    switch (this.selectedDateFilter) {
      case 'all_time':

        startDate = null;
        endDate = null;
        break;
      case 'this_month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date();
        break;
      case 'last_3_months':
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        endDate = new Date();
        break;
      case 'last_6_months':
        startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        endDate = new Date();
        break;
      case 'this_year':
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = new Date();
        break;
      case 'last_year':
        startDate = new Date(now.getFullYear() - 1, 0, 1);
        endDate = new Date(now.getFullYear() - 1, 11, 31);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date();
    }

    this.dateFilterParams = {
      startDate: startDate,
      endDate: endDate
    };

  }

  getJobInterviewTotal(): number {
    const total = this.interviewCardData.InterviewScheduled +
      this.interviewCardData.InterviewCompleted +
      this.interviewCardData.Cancelled +
      this.interviewCardData.ReviewPending +
      this.interviewCardData.Rejected +
      this.interviewCardData.FinalSelection;

    return total;
  }

  navigateToInterview(status: string): void {

    if (status) {
      this.router.navigate([ '/interviewer/interviews' ], { queryParams: { status: status } });
    } else {
      this.router.navigate([ '/interviewer/interviews' ]);
    }
  }

  onChildComponentStartLoading(): void {
    this.loadingService.showLoading();
  }

  onChildComponentFinishLoading(): void {
    this.loadingService.hideLoading();
  }


  getDashboardData(): void {

    if (!this.selectedUser && this.loginData?.user) {
      this.selectedUser = this.loginData.user;
    }

    this.updateDateFilterParams();
    this.getDashboardSummary(this.dateFilterParams?.startDate, this.dateFilterParams?.endDate);
    this.getInterviewerDashboard(this.dateFilterParams?.startDate, this.dateFilterParams?.endDate);
  }


  getDashboardSummary(startDate?: Date | null, endDate?: Date | null) {
    this.loadingService.showLoading();


    const apiStartDate = startDate || '';
    const apiEndDate = endDate || '';

    this.interviewerService.getinterviewerdashboardinterviewsdatasummary(this.userID || this.loginData?.userID, apiStartDate, apiEndDate).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.interviewDataSummary = res.data;


          if (res.data && res.data.interviewsDataSummaryDTOs) {
            const statusCounts = res.data.interviewsDataSummaryDTOs;
            this.interviewCardData = {
              FinalSelection: this.getCountByStatus(statusCounts, 'FinalSelection') || this.getCountByStatus(statusCounts, 'FinalReview') || 0,
              Cancelled: this.getCountByStatus(statusCounts, 'Cancelled') || 0,
              InterviewScheduled: this.getCountByStatus(statusCounts, 'InterviewScheduled') || 0,
              InterviewCompleted: this.getCountByStatus(statusCounts, 'InterviewCompleted') || 0,
              ReviewPending: this.getCountByStatus(statusCounts, 'ReviewPending') || this.getCountByStatus(statusCounts, 'FeedbackPending') || 0,
              Rejected: this.getCountByStatus(statusCounts, 'Rejected') || 0,
            };

            const totalInterviews = this.getJobInterviewTotal();
            if (totalInterviews === 0 && (startDate || endDate)) {
              this.getDashboardSummaryWithoutDateFilter();
            }
          } else {

            if (startDate || endDate) {
              this.getDashboardSummaryWithoutDateFilter();
            }
          }
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    })
  }

  getDashboardSummaryWithoutDateFilter() {
    this.interviewerService.getinterviewerdashboardinterviewsdatasummary(this.userID || this.loginData?.userID, '', '').subscribe({
      next: (res: any) => {
        if (res.success && res.data && res.data.interviewsDataSummaryDTOs) {
          this.interviewDataSummary = res.data;
          const statusCounts = res.data.interviewsDataSummaryDTOs;
          this.interviewCardData = {
            FinalSelection: this.getCountByStatus(statusCounts, 'FinalSelection') || this.getCountByStatus(statusCounts, 'FinalReview') || 0,
            Cancelled: this.getCountByStatus(statusCounts, 'Cancelled') || 0,
            InterviewScheduled: this.getCountByStatus(statusCounts, 'InterviewScheduled') || 0,
            InterviewCompleted: this.getCountByStatus(statusCounts, 'InterviewCompleted') || 0,
            ReviewPending: this.getCountByStatus(statusCounts, 'ReviewPending') || this.getCountByStatus(statusCounts, 'FeedbackPending') || 0,
            Rejected: this.getCountByStatus(statusCounts, 'Rejected') || 0,
          };
        }
      },
      error: (err: any) => {

      }
    });
  }

  getAvailableBalance(): void {

    const filterForm = {
      pageOffSet: 1,
      pageSize: 10,
      startDate: null,
      endDate: null,
      interviewerUserID: Number(this.userID || this.loginData?.userID),
      searchParameter: '',
      sortBy: null
    };

    this.interviewerService.getcompletedinterviews(filterForm).subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.availableBalance = res.data.avilableBalance || 0;
        }
      },
      error: (err: any) => {
        this.availableBalance = 0;
      }
    });
  }

  loadEbotScreeningStatus(freelancerUserId: number): void {
    if (!freelancerUserId) {
      this.ebotScreeningStatus = null;
      this.ebotScreeningMessage = '';
      this.ebotInterviewToken = null;
      return;
    }

    this.freelancerInterviewService.getInterviewsByFreelancerId(freelancerUserId).subscribe(
      (response: any) => {
        // Handle both direct array response and wrapped response
        let interviews = [];
        if (Array.isArray(response)) {
          interviews = response;
        } else if (response?.data && Array.isArray(response.data)) {
          interviews = response.data;
        } else if (response?.success && response?.data && Array.isArray(response.data)) {
          interviews = response.data;
        }

        if (interviews.length === 0) {
          // No interviews found
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Pending';
          this.ebotInterviewToken = null;
          return;
        }

        // Filter for bot interviews (interviewType = 1)
        const botInterviews = interviews.filter((interview: any) => 
          interview.interviewType === 1 || interview.interviewType === 'BotInterview'
        );

        if (botInterviews.length === 0) {
          // No bot interview scheduled
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Pending';
          this.ebotInterviewToken = null;
          return;
        }

        // Sort by StartTime descending (most recent first) - matching API logic
        botInterviews.sort((a: any, b: any) => {
          const dateA = new Date(a.startTime || a.scheduledDate || 0).getTime();
          const dateB = new Date(b.startTime || b.scheduledDate || 0).getTime();
          return dateB - dateA;
        });

        // Get the latest bot interview (matching API: OrderByDescending StartTime, FirstOrDefault)
        const latestBotInterview = botInterviews[0];
        
        // Handle enum values - convert to string if needed
        // Enum can come as: "Completed", "completed", 3 (number), or "3" (string)
        let status = '';
        if (typeof latestBotInterview.status === 'number') {
          // Handle enum number: 1=Scheduled, 2=InProgress, 3=Completed, 4=Cancelled, 5=Expired, 6=Failed
          const statusMap: { [key: number]: string } = {
            1: 'scheduled',
            2: 'inprogress',
            3: 'completed',
            4: 'cancelled',
            5: 'expired',
            6: 'failed'
          };
          status = statusMap[latestBotInterview.status] || '';
        } else {
          status = (latestBotInterview.status?.toString() || latestBotInterview.status || '').toLowerCase().trim();
        }
        
        const now = new Date();

        // IMPORTANT: Check for "completed" status FIRST, before checking for tokens
        // This ensures failed interviews are detected even if token exists
        if (status === 'completed') {
          // Check if results exist and have PassedStatus
          // Results might be in the response or might need to be checked
          const results = latestBotInterview.results || [];
          
          if (Array.isArray(results) && results.length > 0) {
            // Check if ANY result has Failed status (matching API logic)
            const hasFailedResult = results.some((result: any) => {
              const passedStatus = (result.passedStatus?.toString() || result.passedStatus || '').toLowerCase().trim();
              return passedStatus === 'failed';
            });
            
            const hasPassedResult = results.some((result: any) => {
              const passedStatus = (result.passedStatus?.toString() || result.passedStatus || '').toLowerCase().trim();
              return passedStatus === 'passed';
            });

            if (hasFailedResult) {
              this.ebotScreeningStatus = 'failed';
              this.ebotScreeningMessage = 'Ebot screening: Failed';
              this.ebotInterviewToken = null;
              return;
            } else if (hasPassedResult) {
              this.ebotScreeningStatus = 'completed';
              this.ebotScreeningMessage = 'Ebot screening: Passed';
              this.ebotInterviewToken = null;
              return;
            } else {
              // Completed but no clear pass/fail status
              this.ebotScreeningStatus = 'completed';
              this.ebotScreeningMessage = 'Ebot screening: Completed';
              this.ebotInterviewToken = null;
              return;
            }
          } else {
            // Completed but no results in response - might need to fetch separately
            // For now, show as completed (results might be loading or not included in this endpoint)
            this.ebotScreeningStatus = 'completed';
            this.ebotScreeningMessage = 'Ebot screening: Completed';
            this.ebotInterviewToken = null;
            return;
          }
        }

        // Match API logic exactly:
        // 1. If status is "scheduled" -> "Scheduled"
        if (status === 'scheduled') {
          this.ebotScreeningStatus = 'scheduled';
          this.ebotScreeningMessage = 'Ebot screening: Scheduled';
          this.ebotInterviewToken = latestBotInterview.interviewToken || null;
          return;
        }

        // 2. If status is "inprogress" -> "In Progress"
        if (status === 'inprogress') {
          this.ebotScreeningStatus = 'scheduled';
          this.ebotScreeningMessage = 'Ebot screening: In Progress';
          this.ebotInterviewToken = latestBotInterview.interviewToken || null;
          return;
        }

        // 3. If status is "failed" (direct status)
        if (status === 'failed') {
          this.ebotScreeningStatus = 'failed';
          this.ebotScreeningMessage = 'Ebot screening: Failed';
          this.ebotInterviewToken = null;
          return;
        }

        // 4. If status is "cancelled"
        if (status === 'cancelled') {
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Cancelled';
          this.ebotInterviewToken = null;
          return;
        }

        // 5. If status is "expired"
        if (status === 'expired') {
          this.ebotScreeningStatus = 'pending';
          this.ebotScreeningMessage = 'Ebot screening: Expired';
          this.ebotInterviewToken = null;
          return;
        }

        // 6. For any other status or if interview has token and not expired, show as scheduled
        if (latestBotInterview.interviewToken) {
          // Check if expired
          const isExpired = latestBotInterview.expiryDate ? 
            new Date(latestBotInterview.expiryDate) <= now :
            (latestBotInterview.endTime ? new Date(latestBotInterview.endTime) <= now : false);

          if (!isExpired) {
            this.ebotScreeningStatus = 'scheduled';
            this.ebotScreeningMessage = 'Ebot screening: Scheduled';
            this.ebotInterviewToken = latestBotInterview.interviewToken;
            return;
          }
        }

        // No active interview found - set to pending but don't set token (no interview to take)
        this.ebotScreeningStatus = 'pending';
        this.ebotScreeningMessage = 'Ebot screening: Pending';
        this.ebotInterviewToken = null;
      },
      (error: any) => {
        console.error('Error loading ebot screening status:', error);
        this.ebotScreeningStatus = null;
        this.ebotScreeningMessage = '';
        this.ebotInterviewToken = null;
      }
    );
  }

  navigateToEbotInterview(): void {
    if (this.ebotInterviewToken) {
      this.router.navigate(['/freelancer-interview'], { queryParams: { token: this.ebotInterviewToken } });
    }
  }


  getCountByStatus(statusArray: any[], status: string): number {
    if (!statusArray || !Array.isArray(statusArray)) {
      return 0;
    }
    const statusItem = statusArray.find((item: any) => item.status === status);
    return statusItem ? statusItem.count : 0;
  }

  getInterviewerDashboardData(): any {
    return {
      externalInterviewerTodayList: this.interviewList,
      upcommingInterviewList: this.upcomingInterview
    };
  }
}