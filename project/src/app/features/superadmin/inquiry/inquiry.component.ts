import { Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { MessageService } from 'primeng/api';
import { debounceTime, Subscription } from 'rxjs';
export interface enquiryPayload {
  searchParameter: string,
  startDate: number,
  endDate: number,
  pageOffSet: number,
  pageSize: number
}
export interface sendEnquiry {
  enquiryID: number;
  email: string;
  response: string;
}

@Component({
  selector: 'hb-inquiry',
  templateUrl: './inquiry.component.html',
  styleUrl: './inquiry.component.scss'
})
export class InquiryComponent {

  searchForm!: FormGroup;
  payloadInquiry!:enquiryPayload;
  inquiryData: any[] = [];
  successDialog: boolean = false;
  viewResponse: boolean = false;
  transactions: any = []
  dialogData: any = {};
  obs: Subscription = new Subscription;
  response: string = '';
  selectedItem: any;
  totalCount: number = 0; 
  block: any;
  first: number = 0;
  rows: number = 10;
  page: number = 1; 

  items = [
    {
      label: 'View',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 9C12.7956 9 13.5587 9.31607 14.1213 9.87868C14.6839 10.4413 15 11.2044 15 12C15 12.7956 14.6839 13.5587 14.1213 14.1213C13.5587 14.6839 12.7956 15 12 15C11.2044 15 10.4413 14.6839 9.87868 14.1213C9.31607 13.5587 9 12.7956 9 12C9 11.2044 9.31607 10.4413 9.87868 9.87868C10.4413 9.31607 11.2044 9 12 9ZM12 4.5C17 4.5 21.27 7.61 23 12C21.27 16.39 17 19.5 12 19.5C7 19.5 2.73 16.39 1 12C2.73 7.61 7 4.5 12 4.5ZM3.18 12C3.98825 13.6503 5.24331 15.0407 6.80248 16.0133C8.36165 16.9858 10.1624 17.5013 12 17.5013C13.8376 17.5013 15.6383 16.9858 17.1975 16.0133C18.7567 15.0407 20.0117 13.6503 20.82 12C20.0117 10.3497 18.7567 8.95925 17.1975 7.98675C15.6383 7.01424 13.8376 6.49868 12 6.49868C10.1624 6.49868 8.36165 7.01424 6.80248 7.98675C5.24331 8.95925 3.98825 10.3497 3.18 12Z" fill="#22BD52"/>
      </svg>
      `,
      command: (event: any) => {
      }
    }
  ]

  constructor(
    private router: Router,
    private sanitizer: DomSanitizer,
    private loadingService: LoadingSpinnerService,
    private superAdminServiceService: SuperAdminServiceService,
    private fb: FormBuilder,
    private toastService: MessageService,

  ) { }
  ngOnInit() {
    this.buildForm();
    this.fetchEnquiryData();
    this.obs = this.searchForm.controls['searchParameter'].valueChanges
          .pipe(debounceTime(500))
          .subscribe((data: any) => {
            this.fetchEnquiryData()
          });
  }

  buildForm() {
    this.searchForm = this.fb.group({
      searchParameter: [null],
      startDate: [null],
      endDate: [null],
      pageOffSet: [1],
      pageSize: [10], 
    })
  }

  fetchEnquiryData() {
    this.loadingService.showLoading();
    let formObject = <any>{}
    formObject.searchParameter = this.searchForm.value.searchParameter ? this.searchForm.value.searchParameter == '' ? null : this.searchForm.value.searchParameter : null
    this.superAdminServiceService.getEnquirySuperadmin(this.searchForm.value).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.transactions = res.data.enquiryData;
        this.totalCount = res.data.totalCount;
        this.response = '';
      },
      error: () => {
        this.loadingService.hideLoading();
      }
    },
    )
  }
  getCurrentPage(): number {
    return this.searchForm.controls['pageOffSet'].value || 1;
  }

  getTotalPages(): number {
    const pageSize = this.searchForm.controls['pageSize'].value || 10;
    return Math.ceil(this.totalCount / pageSize);
  }

  onCustomPageChange(page: number) {
    const pageSize = this.searchForm.controls['pageSize'].value || 10;
    this.first = (page - 1) * pageSize;
    this.searchForm.patchValue({
      pageOffSet: page,
      pageSize: pageSize
    });
    this.fetchEnquiryData();
  }

  onPageChange(event: any) {
    this.first = event.page * event.rows; 
    this.searchForm.patchValue({
      pageOffSet: event.page + 1,
      pageSize: event.rows 
    });
    console.log("check",event)
    this.fetchEnquiryData();
  }


  viewStatus(item: any) { 
    this.viewResponse = true
    this.selectedItem = item;
  }


  
  getSvg(svgContent: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(svgContent);
  }

  okay() {
    this.successDialog = false;
  }
  cancel() {
    this.viewResponse = false
    this.selectedItem.response = '';
    this.response = '';
  }

  sendResponse() {
    this.loadingService.showLoading();
    this.response = this.response.trim();
    let viewpayload: {
      enquiryID: number;
      email: string;
      response: string;
    } = {
      enquiryID: this.selectedItem.enquiryID,
      email: this.selectedItem.email,
      response: this.selectedItem.response ? this.selectedItem.response : this.response
    };
    this.superAdminServiceService.getSendenquirySuperadmin(viewpayload).subscribe({
      next: (res: any) => {
        // this.toastService.add({
        //   summary: 'Success',
        //   severity: 'success',
        //   detail: res?.message,
        // });
        this.loadingService.hideLoading();
        setTimeout(()=>{
          this.successDialog = true; 
        },1500)
        this.ngOnInit();
        this.response = ''
        this.viewResponse = false;
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    })
  }
  get responseText(): string {
    return this.selectedItem?.response || '';
  }

  onBack() {
    window.history.back();
  }

}
