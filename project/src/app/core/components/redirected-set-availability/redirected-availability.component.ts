import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { IGetAvailability, ISetAvailability } from '../../../features/company/models/company.model';
import { CompanyService } from '../../../features/company/services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { CandidateService } from '../../../features/candidate/candidate.service';

@Component({
  selector: 'hb-redirected-set-availability',
  templateUrl: './redirected-availability.component.html',
  styleUrl: './redirected-availability.component.scss'
})
export class RedirectedSetAvailability implements OnInit {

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
  token: any

  events: IGetAvailability | {} = {};
  fetchedData: any
  constructor(
    private loaderService: LoadingSpinnerService,
    private userService: UserService,
    private companyService: CompanyService,
    private router: Router, private activatedRoute: ActivatedRoute,
    private toastService: MessageService
  ) { }


  ngOnInit(): void {
    this.index = 0;
    const loginData = this.userService.getLoginData();
    if (typeof loginData === 'object') {

      this.activatedRoute.queryParamMap.subscribe((params: any) => {
        if (!params.params.token) {
          this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Invalid url' });
          this.router.navigate(['/home']);
        }
        else {
          this.token = params.params.token
        }
      })

      this.companyService.getAvailabilityRedirect(this.token).subscribe({
        next: (data: any) => {
          this.fetchedData = data.data;
          console.log(data);
          this.activatedRoute.queryParams.subscribe((params: any) => {
            console.log(params);
            if (params?.type) {
              this.index = 1;
            } else {
              this.index = 0;
            }
          });
        },
        error: (error) => {
        }
      })
    }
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
    this.companyService.setAvailability(ev).subscribe({
      next: (data: any) => {
        setTimeout(() => {
          this.apiCallMade = true;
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
            console.log('else part');
            this.router.navigate([], {
              relativeTo: this.activatedRoute,
              queryParams: {}, // Clear query params
              queryParamsHandling: ''
            });
          }
          this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
          this.loaderService.hideLoading();
          this.fetchedData = null
          this.ngOnInit(); // Optionally, refresh data if needed
        }, 1000);
      },
      error: (error) => {
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'error', summary: 'Error', detail: error.message });
      }
    });
  }




}
