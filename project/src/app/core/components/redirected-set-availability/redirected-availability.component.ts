import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import {
  IGetAvailability,
  ISetAvailability,
} from '../../../features/company/models/company.model';
import { CompanyService } from '../../../features/company/services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonService } from '../../../shared/services/common.service';
import { Location } from '@angular/common';

@Component({
  selector: 'hb-redirected-set-availability',
  templateUrl: './redirected-availability.component.html',
  styleUrl: './redirected-availability.component.scss',
})
export class RedirectedSetAvailability implements OnInit {
  companyUsers: any;
  timeZone = [
    {
      timeZoneName: 'Eastern Standard Time (EST)  ',
      timeZoneValue: 1,
    },
    {
      timeZoneName: 'Central European Time (CET)  ',
      timeZoneValue: 2,
    },
    {
      timeZoneName: 'Australian Eastern Standard Time (AEST)  ',
      timeZoneValue: 3,
    },
    {
      timeZoneName: 'Indian Standard Time (IST)  ',
      timeZoneValue: 4,
    },
    {
      timeZoneName: 'Japan Standard Time (JST)  ',
      timeZoneValue: 5,
    },
  ];
  selectedTimeZone: string = '';
  index = 0;
  token: any;

  events: IGetAvailability | {} = {};
  fetchedData: any;
  isRescheduled: boolean = false;
  calledBy: any;
  constructor(
    private loaderService: LoadingSpinnerService,
    private userService: UserService,
    private companyService: CompanyService,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private toastService: MessageService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private commonService: CommonService,
    private location: Location
  ) {}

  ngOnInit(): void {
    this.isRescheduled =
      this.activatedRoute.snapshot.url[0].path ===
      'reschedule-set-availability';
    console.log('this component loaded');
    this.index = 0;
    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.token = params['token'];
      this.calledBy = params['calledBy'];
      if (this.token) {
        this.fetchAvailability('aa');
      }
    });
  }

  fetchAvailability(mode?: any) {
    this.loaderService.showLoading();
    this.companyService.getAvailabilityRedirect(this.token).subscribe({
      next: (data: any) => {
        this.fetchedData = data;
        this.activatedRoute.queryParams.subscribe((params: any) => {
          if (params?.type) {
            this.index = 1;
          } else {
            this.index = 0;
          }
        });
        if (mode === 'calendar') {
          console.log('if part');
          this.router.navigate([], {
            relativeTo: this.activatedRoute,
            queryParams: {
              type: 'calendar',
              month: this.currentActiveMonth,
              year: this.currentActiveYear,
              token: this.token,
            },
            queryParamsHandling: 'merge',
          });
        } else {
          console.log('else part');
          if (!this.isRescheduled) {
            this.router.navigate([], {
              relativeTo: this.activatedRoute,
              queryParams: {
                token: this.token,
              },
              queryParamsHandling: '',
            });
          }
        }

        this.loaderService.hideLoading();
      },
      error: (err: any) => {
        console.log(err);

        this.loaderService.hideLoading();
      },
    });
  }

  apiCallMade = false;
  currentActiveYear: any;
  currentActiveMonth: any;

  setActiveData(e: any) {
    this.currentActiveMonth = e.month;
    this.currentActiveYear = e.year;
  }

  setAvailability(ev: ISetAvailability, mode: any) {
    this.loaderService.showLoading();
    this.index = 0;
    this.setAvailabilityNormal(ev, mode);
  }

  setAvailabilityNormal(ev: ISetAvailability, mode: any) {
    this.companyService.setAvailabilityRedirect(ev).subscribe({
      next: (data: any) => {
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: data.message,
        });

        this.fetchedData = null;
        if (this.isRescheduled) {
          if (this.calledBy == 'candidate') {
            this.commonService
              .inviteinterviewerstomatchcandidateslottoken(this.token)
              .subscribe({
                next: (res: any) => {
                  if (data.success) {
                    this.loaderService.hideLoading();
                    this.toastService.add({
                      severity: 'success',
                      summary: 'Success',
                      detail: data?.message,
                    });
                  }
                  setTimeout(() => {
                    this.router.navigate(['/home']);
                  }, 100);
                },
                error: (err: Error) => {
                  this.loaderService.hideLoading();
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: this.userService.getErrorMassage(),
                  });
                },
              });
          } else {
            this.setAvailabilityForReschedule(ev, mode);
          }
        } else {
          this.loaderService.hideLoading();
          setTimeout(() => {
            this.router.navigate(['/home']);
          }, 100);
        }
      },
      error: (error) => {
        this.loaderService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: error.message,
        });
      },
    });
  }

  setAvailabilityForReschedule(ev: ISetAvailability, mode: any) {
    let data: {
      interviewScheduleID: number;
      candidateUserID: number;
      interviewerUserID: number | null;
      jobPostID: number;
      userID: number;
    } = {
      interviewScheduleID: 0,
      candidateUserID: 0,
      interviewerUserID: 0,
      jobPostID: 0,
      userID: 0,
    };
    let token: string = '';
    this.activatedRoute.queryParams.subscribe((params: any) => {
      data.interviewScheduleID = Number(params['interviewScheduleID']);
      data.candidateUserID = Number(params['id1']);
      data.interviewerUserID = Number(params['interviewerUserID'])
        ? Number(params['interviewerUserID'])
        : null;
      data.jobPostID = Number(params['jobPostID']);
      token = params['token'];
    });
    this.commonService.rescheduleinterviewtoken(token).subscribe({
      next: (data: any) => {
        if (data.success) {
          this.loaderService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: data.message,
          });
        }
        setTimeout(() => {
          this.router.navigate(['/home']);
        }, 100);
      },
      error: (err: any) => {
        this.loaderService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
        });
      },
    });
  }

  goBack() {
    this.router.navigate(['/']);
  }

  onBack() {
    // Check if there are query params, if so, we need to go back twice
    // to skip the intermediate history entry created by query param navigation
    const hasQueryParams = this.activatedRoute.snapshot.queryParams['type'];
    
    if (hasQueryParams) {
      // Go back twice: once to remove query params, once to go to previous page
      this.location.back();
      setTimeout(() => {
        this.location.back();
      }, 10);
    } else {
      // No query params, just go back once
      this.location.back();
    }
  }
}
