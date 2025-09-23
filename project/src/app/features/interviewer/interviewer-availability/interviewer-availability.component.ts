import { Component, OnInit, ViewChild } from '@angular/core';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { IGetAvailability, ISetAvailability } from '../models/interviewer.model';
import { ActivatedRoute, Router } from '@angular/router';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { CandidateService } from '../../candidate/candidate.service';
import { CommonService } from '../../../shared/services/common.service';
import { WeeklyHoursComponent } from '../../../shared/components/weekly-hours/weekly-hours.component';
import { CanComponentDeactivate } from '../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'hb-interviewer-availability',
  templateUrl: './interviewer-availability.component.html',
  styleUrl: './interviewer-availability.component.scss'
})
export class InterviewerAvailabilityComponent implements OnInit, CanComponentDeactivate {
  @ViewChild(WeeklyHoursComponent, { static: false }) weeklyCompnent!: WeeklyHoursComponent;
  companyUsers: any;
  timeZone = [{
    timeZoneName: 'Eastern Standard Time (EST)  ',
    timeZoneValue: 1
  },
  {
    timeZoneName: 'Central European Time (CET)  ',
    timeZoneValue: 2
  },
  {
    timeZoneName: 'Australian Eastern Standard Time (AEST)  ',
    timeZoneValue: 3
  },
  {
    timeZoneName: 'Indian Standard Time (IST)  ',
    timeZoneValue: 4
  },
  {
    timeZoneName: 'Japan Standard Time (JST)  ',
    timeZoneValue: 5
  }
  ];
  selectedTimeZone: string = '';
  index = 0;
  events: IGetAvailability | {} = {};
  fetchedData: any
  isRescheduled: boolean = false;
  loginData: any;
  constructor(private loaderService: LoadingSpinnerService,
    private userService: UserService,
    private candidateService: CandidateService,
    private availabilitySrvc: AvailabilityService,
    private loadingService: LoadingSpinnerService,
    private router: Router, private activatedRoute: ActivatedRoute,
    private toastService: MessageService,
    private commonService: CommonService) { }


  ngOnInit(): void {
    this.isRescheduled = this.activatedRoute.snapshot.url[0].path === 'reschedule-set-availability' ? true : false
    this.index = 0;
    this.loginData = this.userService.getLoginData();
    if (typeof this.loginData === 'object') {
      this.fetchAvailability('aa')
    }
  }

  fetchAvailability(mode?: any) {
    this.loaderService.showLoading();
    this.availabilitySrvc.getAvailabilityByUser().subscribe({
      next: (data: any) => {
        this.fetchedData = data;
        
        // Log timezone information for debugging
        console.log('Interviewer Availability data received:', {
          timezone: this.availabilitySrvc.currentTiemZone,
          utcOffset: this.availabilitySrvc.currentUtcOffset,
          data: data
        });
        
        this.activatedRoute.queryParams.subscribe((params: any) => {
          if (params?.type) {
            this.index = 1;
          } else {
            this.index = 0;
          }
        });

        if (mode === 'calendar') {
          this.router.navigate([], {
            relativeTo: this.activatedRoute,
            queryParams: {
              type: 'calendar',
              month: this.currentActiveMonth,
              year: this.currentActiveYear
            },
            queryParamsHandling: 'merge'
          });
        } else {
          if(!this.isRescheduled){
            this.router.navigate([], {
              relativeTo: this.activatedRoute,
              queryParams: {}, // Clear query params
              queryParamsHandling: ''
            });
          }
        }
        this.loaderService.hideLoading();
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    });
  }

  apiCallMade = false
  currentActiveYear: any
  currentActiveMonth: any

  setActiveData(e: any) {
    this.currentActiveMonth = e.month
    this.currentActiveYear = e.year
  }


  setAvailability(ev: ISetAvailability, mode: any) {
    this.loaderService.showLoading();
    this.index = 0;
    this.setAvailabilityNormal(ev, mode);
  }

  setAvailabilityNormal(ev: ISetAvailability, mode:any){
    this.candidateService.setAvailability(ev).subscribe({
      next: (data: any) => {
        this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        this.fetchedData = null
        if(this.isRescheduled){
          this.setAvailabilityForReschedule(ev, mode)
        }
        this.fetchAvailability(mode)
        this.weeklyCompnent.ngOnInit();

      },
      error: (error) => {
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'error', summary: 'Error', detail: error.message });
      }
    });
  }

  setAvailabilityForReschedule(ev: ISetAvailability, mode:any){
    let data: {
      interviewScheduleID: number,
      candidateUserID: number,
      interviewerUserID: number,
      jobPostID: number,
      userID: number
    } = {
      interviewScheduleID: 0,
      candidateUserID: 0,
      interviewerUserID: 0,
      jobPostID: 0,
      userID: this.loginData.user.userID
    }
    this.activatedRoute.queryParams.subscribe((params: any) => {
      data.interviewScheduleID = Number(params['interviewScheduleID']);
      data.candidateUserID = Number(params['candidateUserID']);
      data.interviewerUserID = Number(params['interviewerUserID']);
      data.jobPostID = Number(params['jobPostID']);
    });
    this.commonService.rescheduleInterview(data).subscribe({
      next: (data: any) => {
        if(data.success) {
          this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        }
      }, error: (err: any) => {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: this.userService.getErrorMassage() });
      }
    })
  }

  goBack() {
    this.router.navigate(['/']);
  }

  canDeactivate(): boolean {
    if (this.weeklyCompnent && this.weeklyCompnent.hasUnsavedChanges()) {
      return window.confirm('You have unsaved changes! Are you sure you want to leave?');
    }
    return true
  }

}
