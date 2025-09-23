import { Component, OnInit, ViewChild } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { CompanyService } from '../services/company.service';
import { MessageService } from 'primeng/api';
import { IGetAvailability, ISetAvailability } from '../models/company.model';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonService } from '../../../shared/services/common.service';
import { CanComponentDeactivate } from '../../../core/guards/unsaved-changes.guard';
// Removed WeeklyHoursComponent import since we're only using calendar now

@Component({
  selector: 'hb-company-set-availability',
  templateUrl: './company-set-availability.component.html',
  styleUrl: './company-set-availability.component.scss'
})
export class CompanySetAvailabilityComponent implements OnInit, CanComponentDeactivate {
  // Removed WeeklyHoursComponent reference since we're only using calendar now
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
  // Removed index since we only have calendar view now
  events: IGetAvailability | {} = {};
  fetchedData: any;
  isRescheduled: boolean = false;
  loginData: any;
  constructor(private loaderService: LoadingSpinnerService,
    private userService: UserService,
    private companyService: CompanyService,
    private availabilitySrvc: AvailabilityService,
    private loadingService: LoadingSpinnerService,
    private router: Router, private activatedRoute: ActivatedRoute,
    private toastService: MessageService,
    private commonService: CommonService) { }


  ngOnInit(): void {
    this.isRescheduled = this.activatedRoute.snapshot.url[0].path === 'reschedule-set-availability';
    this.loginData = this.userService.getLoginData();
    if (typeof this.loginData === 'object') {
      this.fetchAvailability('calendar') // Default to calendar view
    }
  }

  fetchAvailability(mode?: any) {
    this.loaderService.showLoading();
    this.availabilitySrvc.getAvailabilityByUser().subscribe({
      next: (data: any) => {
        this.fetchedData = data;
        
        // Log timezone information for debugging
        console.log('Availability data received:', {
          timezone: this.availabilitySrvc.currentTiemZone,
          utcOffset: this.availabilitySrvc.currentUtcOffset,
          data: data
        });
        
        // Calendar is now the default view, no need to check tab index
        // Always navigate to calendar view since it's the only view now
        this.router.navigate([], {
          relativeTo: this.activatedRoute,
          queryParams: {
            type: 'calendar',
            month: this.currentActiveMonth,
            year: this.currentActiveYear
          },
          queryParamsHandling: 'merge'
        });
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

  // Removed onTabChange since we no longer have tabs

  goBack() {
    this.router.navigate(['/']);
  }

  setAvailability(ev: ISetAvailability, mode: any) {
    this.loaderService.showLoading();
    this.setAvailabilityNormal(ev, mode)
  }

  setAvailabilityNormal(ev: ISetAvailability, mode: any) {
    this.companyService.setAvailability(ev).subscribe({
      next: (data: any) => {
        this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        this.fetchedData = null
        if (this.isRescheduled) {
          this.setAvailabilityForReschedule(ev, mode)
        }
        this.fetchAvailability(mode)
        // Calendar is now the default view, no need to refresh weekly component
        
      },
      error: (error) => {
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'error', summary: 'Error', detail: error.message });
      }
    });
  }

  setAvailabilityForReschedule(ev: ISetAvailability, mode: any) {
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
      userID: this.loginData.userID
    }
    this.activatedRoute.queryParams.subscribe((params: any) => {
      data.interviewScheduleID = Number(params['interviewScheduleID']);
      data.candidateUserID = Number(params['candidateUserID']);
      data.interviewerUserID = Number(params['interviewerUserID']);
      data.jobPostID = Number(params['jobPostID']);
    });
    this.commonService.rescheduleInterview(data).subscribe({
      next: (data: any) => {
        if (data.success) {
          this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        }
      }, error: (err: any) => {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: this.userService.getErrorMassage() });
      }
    })
  }

  canDeactivate(): boolean {
    // Since we only have calendar now, always allow deactivation
    return true
  }

}
