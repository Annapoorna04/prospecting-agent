import { MessageService } from 'primeng/api';
import { debounceTime, Subject } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { UserService } from '../../../shared/services/user.service';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';

interface IPointDataPayload {
  currencyID: number,
  amount: number,
  points: number,
  createdBy: string,
  isActive?: boolean
}

@Component({
  selector: 'hb-point-setup',
  templateUrl: './point-setup.component.html',
  styleUrl: './point-setup.component.scss'
})

export class PointSetupComponent {

  searchStr: string = '';
  pointData: any[] = [];
  dialogVisible: boolean = false;
  pointSetupPopup: boolean = false;
  filterPayload: any
  message: string = '';
  items = [
    {
      label: 'status',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
          <g clip-path="url(#clip0_14329_39439)">
          <path d="M5.83341 4.66666C6.27544 4.66666 6.69937 4.84225 7.01193 5.15481C7.32449 5.46737 7.50008 5.8913 7.50008 6.33332C7.50008 6.77535 7.32449 7.19927 7.01193 7.51183C6.69937 7.82439 6.27544 7.99999 5.83341 7.99999C5.39139 7.99999 4.96746 7.82439 4.6549 7.51183C4.34234 7.19927 4.16675 6.77535 4.16675 6.33332C4.16675 5.8913 4.34234 5.46737 4.6549 5.15481C4.96746 4.84225 5.39139 4.66666 5.83341 4.66666Z" stroke="#22BD52" stroke-width="1.66667"/>
          <path d="M19.1666 1.33334H5.83325C4.50717 1.33334 3.2354 1.86013 2.29772 2.79781C1.36004 3.73549 0.833252 5.00726 0.833252 6.33334C0.833252 7.65943 1.36004 8.9312 2.29772 9.86888C3.2354 10.8066 4.50717 11.3333 5.83325 11.3333H19.1666C19.8232 11.3333 20.4734 11.204 21.08 10.9527C21.6866 10.7015 22.2378 10.3332 22.7021 9.86888C23.1664 9.40458 23.5347 8.85339 23.786 8.24676C24.0373 7.64013 24.1666 6.98995 24.1666 6.33334C24.1666 5.67673 24.0373 5.02655 23.786 4.41993C23.5347 3.8133 23.1664 3.2621 22.7021 2.79781C22.2378 2.33352 21.6866 1.96522 21.08 1.71395C20.4734 1.46267 19.8232 1.33334 19.1666 1.33334ZM19.1666 21.3333C18.7246 21.3333 18.3006 21.1577 17.9881 20.8452C17.6755 20.5326 17.4999 20.1087 17.4999 19.6667C17.4999 19.2246 17.6755 18.8007 17.9881 18.4882C18.3006 18.1756 18.7246 18 19.1666 18C19.6086 18 20.0325 18.1756 20.3451 18.4882C20.6577 18.8007 20.8333 19.2246 20.8333 19.6667C20.8333 20.1087 20.6577 20.5326 20.3451 20.8452C20.0325 21.1577 19.6086 21.3333 19.1666 21.3333Z" stroke="#22BD52" stroke-width="1.66667"/>
          <path d="M5.83325 24.6667H19.1666C20.4927 24.6667 21.7644 24.1399 22.7021 23.2022C23.6398 22.2645 24.1666 20.9927 24.1666 19.6667C24.1666 18.3406 23.6398 17.0688 22.7021 16.1311C21.7644 15.1934 20.4927 14.6667 19.1666 14.6667H5.83325C4.50717 14.6667 3.2354 15.1934 2.29772 16.1311C1.36004 17.0688 0.833252 18.3406 0.833252 19.6667C0.833252 20.9927 1.36004 22.2645 2.29772 23.2022C3.2354 24.1399 4.50717 24.6667 5.83325 24.6667Z" stroke="#22BD52" stroke-width="1.66667"/>
          </g>
          <defs>
          <clipPath id="clip0_14329_39439">
          <rect width="25" height="25" fill="white" transform="translate(0 0.5)"/>
          </clipPath>
          </defs>
          </svg>`,
    },
    {
      label: 'Edit',
      svg: `<svg width="25" height="25" viewBox="0 0 25 25" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 4.00019L15 7.00019M10 18.0002H18M2 14.0002L1 18.0002L5 17.0002L16.586 5.41419C16.9609 5.03913 17.1716 4.53051 17.1716 4.00019C17.1716 3.46986 16.9609 2.96124 16.586 2.58619L16.414 2.41419C16.0389 2.03924 15.5303 1.82861 15 1.82861C14.4697 1.82861 13.9611 2.03924 13.586 2.41419L2 14.0002Z" stroke="#0465CB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        `,
    },
  ]

  selectedData: any;
  loginData: any;
  currencyData: any;
  addCurrencyPayload: IPointDataPayload = {
    currencyID: 0,
    amount: 0,
    points: 0,
    createdBy: ''
  }
  selectedCurrency: any | undefined
  private readonly searchSubject = new Subject<string>();
  rows: number = 10;
  totalRecords: number = 0;
  mode: string = 'Add';
  first: number = 0;

  constructor(
    private sanitizer: DomSanitizer,
    private userService: UserService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private superAdminService: SuperAdminServiceService
  ) {
    this.initializeSearch();
  }

  ngOnInit() {
    this.buildPayload()
    this.getPointsData()
    this.getcurrencypercountry()
    this.loginData = this.userService.getLoginData();
  }

  buildPayload() {
    this.filterPayload = {
      searchParameter: '',
      pageNumber: 1,
      pageSize: 10
    }
  }

  getPointsData() {
    this.loadingService.showLoading()
    this.superAdminService.getcurrencypoints(this.filterPayload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading()
        this.pointData = res.data.currencyPoints;
        this.totalRecords = res.data.totalCount;
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        if (isPlatformBrowser(this.platformId)) {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage(),
            life: 5000
          });
        }
      }
    })
  }

  onSetPoint() {
    this.mode = 'Add';
    this.resetAddPointForm();
    this.pointSetupPopup = true;
  }

  getSvg(svgContent: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(svgContent);
  }

  onConfirmDeactivate() {
    this.loadingService.showLoading();
    let payload = {
      currencyPointID: this.selectedData.currencyPointID,
      isActive: !this.selectedData.isActive,
      modifiedBy: this.loginData?.email
    }
    this.superAdminService.activatedeactivatecurrencypoints(payload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.getPointsData();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: res.message,
          life: 5000
        });
        this.dialogVisible = false;
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    })
  }

  donePointSetup() {
    this.addCurrencyPayload.currencyID = this.selectedCurrency.currencyID,
      this.addCurrencyPayload.createdBy = this.loginData?.email
    if (this.addCurrencyPayload.currencyID == 0) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please select currency',
        life: 5000
      })
      return;
    } else if (this.addCurrencyPayload.amount == 0) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please enter amount',
        life: 5000
      })
      return;
    } else if (this.addCurrencyPayload.points == 0) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please enter points',
        life: 5000
      })
      return;
    }

    this.loadingService.showLoading();
    if(this.mode == 'Add') {
      this.addPointSetup();
    } else {
      this.updatePointSetup();
    }
    
  }

  addPointSetup(){
    this.superAdminService.addcuurencypoints(this.addCurrencyPayload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: res.message
        })
        this.getPointsData();
        this.pointSetupPopup = false;
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        })
      }
    })
  }

  updatePointSetup(){
    this.superAdminService.updatecurrencypoints(this.addCurrencyPayload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: res.message
        })
        this.getPointsData();
        this.pointSetupPopup = false;
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        })
      }
    })
  }

  getStatus(status: string) {
    return status ? 'De-activate' : 'Activate';
  }

  onMenuClick(item: any, pointData: any) {
    console.log({ item: item, transaction: pointData })
    if (item.label == 'status') {
      this.message = pointData.isActive ? 'Are you sure you want to deactivate this service?' : 'Are you sure you want to activate this service?';
      this.dialogVisible = true;
      this.selectedData = pointData;
    } else if (item.label == 'Edit') {
      this.editPointSetup(pointData)
    }
  }

  editPointSetup(pointData: any) {
    this.loadingService.showLoading();
    this.superAdminService.getpointsbyid(pointData.currencyPointID).subscribe({
      next: (res: any) => {
        this.mode = 'Edit'
        this.loadingService.hideLoading();
        this.addCurrencyPayload = res.data;
        this.selectedCurrency = this.currencyData.find((x: any) => x.currencyID == res.data.currencyID)
        this.pointSetupPopup = true;
      }, error: (err: Error) => {

      }
    })
  }

  onAddPointCancel() {
    this.resetAddPointForm();
    this.pointSetupPopup = false;
  }

  resetAddPointForm(){
    this.addCurrencyPayload = {
      currencyID: 0,
      amount: 0,
      points: 0,
      createdBy: ''
    }
    this.selectedCurrency = null
  }

  getcurrencypercountry() {
    this.superAdminService.getcurrencypercountry().subscribe({
      next: (res: any) => {
        this.currencyData = res.data
      }
    })
  }

  onCurrencyChange(event: any) {
    console.log(event)
  }

  onSearch(event: any) {
    this.searchSubject.next(event);
  }

  private initializeSearch(): void {
    this.searchSubject
      .pipe(debounceTime(500))
      .subscribe((searchParameter: string) => {
        this.filterPayload.searchParameter = searchParameter
        this.getPointsData();
      });
  }

  getCurrentPage(): number {
    return Math.floor(this.first / this.rows) + 1;
  }

  getTotalPages(): number {
    return Math.ceil(this.totalRecords / this.rows);
  }

  onPageChange(page: number) {
    this.first = (page - 1) * this.rows;
    this.filterPayload = {
      searchParameter: this.filterPayload.searchParameter || '',
      pageNumber: page,
      pageSize: this.rows
    };
    this.getPointsData();
  }

  pageChange(event: any) {
    this.first = event.page * event.rows;
    this.filterPayload = {
      searchParameter: '',
      pageNumber: event.page + 1,
      pageSize: event.rows
    }
    this.rows = event.rows;
    this.getPointsData();
  }

  isValid(): boolean {
    if (!this.selectedCurrency) {
      return true;
    } else if (this.addCurrencyPayload.amount < 1) {
      return true;
    } else if (this.addCurrencyPayload.points < 1) {
      return true
    } else {
      return false;
    }
  }

  onBack() {
    window.history.back();
  }
}
