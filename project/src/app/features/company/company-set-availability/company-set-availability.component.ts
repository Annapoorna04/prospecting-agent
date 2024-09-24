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
import { WeeklyHoursComponent } from '../../../shared/components/weekly-hours/weekly-hours.component';

@Component({
  selector: 'hb-company-set-availability',
  templateUrl: './company-set-availability.component.html',
  styleUrl: './company-set-availability.component.scss'
})
export class CompanySetAvailabilityComponent implements OnInit, CanComponentDeactivate {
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
    console.log(this.activatedRoute)
    this.isRescheduled = this.activatedRoute.snapshot.url[0].path === 'reschedule-set-availability' ? true : false
    this.index = 0;
    this.loginData = this.userService.getLoginData();
    if (typeof this.loginData === 'object') {
      this.fetchAvailability('aa')
    }
  }

  fetchAvailability(mode?: any) {
    console.log(mode);

    this.loaderService.showLoading();
    this.availabilitySrvc.getAvailabilityByUser().subscribe({
      next: (data: any) => {
        this.fetchedData = data;
        this.activatedRoute.queryParams.subscribe((params: any) => {
          if (params?.type) {
            this.index = 1;
          } else {
            this.index = 0;
          }
        });
        console.log(mode);

        if (mode === 'calendar') {
          console.log('if part');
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
          console.log('else part');
          if (!this.isRescheduled) {
            this.router.navigate([], {
              relativeTo: this.activatedRoute,
              queryParams: {}, // Clear query params
              queryParamsHandling: ''
            });
          }
        }
        // this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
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
    this.setAvailabilityNormal(ev, mode)
  }

  setAvailabilityNormal(ev: ISetAvailability, mode: any) {
    this.companyService.setAvailability(ev).subscribe({
      next: (data: any) => {
        this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        // this.apiCallMade = true;
        this.fetchedData = null
        if (this.isRescheduled) {
          this.setAvailabilityForReschedule(ev, mode)
        }
        this.fetchAvailability(mode)
        this.weeklyCompnent.ngOnInit();
        // this.loaderService.hideLoading();
        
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
    if (this.weeklyCompnent && this.weeklyCompnent.hasUnsavedChanges()) {
      // Show confirmation dialog if there are unsaved changes in the child
      return window.confirm('You have unsaved changes! Are you sure you want to leave?');
    }
    return true
  }

}
