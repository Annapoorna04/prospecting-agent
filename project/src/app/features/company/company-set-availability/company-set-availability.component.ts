import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { CompanyService } from '../services/company.service';
import { MessageService } from 'primeng/api';
import { IGetAvailability, ISetAvailability } from '../models/company.model';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-company-set-availability',
  templateUrl: './company-set-availability.component.html',
  styleUrl: './company-set-availability.component.scss'
})
export class CompanySetAvailabilityComponent implements OnInit {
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
  constructor(private loaderService: LoadingSpinnerService,
    private userService: UserService,
    private companyService: CompanyService,
    private availabilitySrvc: AvailabilityService,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    private route: ActivatedRoute,
    private toastService: MessageService) { }
  ngOnInit(): void {
    const loginData = this.userService.getLoginData()
    if (typeof loginData === 'object') {
      // this.companyService.getAvailability(loginData.userID).subscribe({
      //   next: (data: any) => {
      //     this.events = data;
      //   },
      //   error: (error) => {
      //   }
      // })

      this.availabilitySrvc.getAvailabilityByUser().subscribe({
        next: (data: any) => {
          this.fetchedData = data.data
          console.log(data);
          this.route.queryParams.subscribe((params: any) => {
            console.log(params);
            if (params?.type) {
              this.index = 1
            }
            else {
              this.index = 0
            }
          })
        },
        error: (err: any) => {
          this.loadingService.hideLoading()
        }
      })
    }

  }
  apiCallMade = false

  setAvailability(ev: ISetAvailability, mode: any) {
    this.loaderService.showLoading();
    this.companyService.setAvailability(ev).subscribe({
      next: (data: any) => {
        this.apiCallMade = true
        this.index = 0
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        setTimeout(() => {
          if (mode == 'calendar') {
            this.router.navigateByUrl("company/set-availability?type=calendar")
          }
          else {
            this.router.navigateByUrl("company/set-availability")
          }
          this.ngOnInit();
        }, 100)
      },
      error: (error) => {
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'error', summary: 'Error', detail: error.message });
      }
    });
  }

}
