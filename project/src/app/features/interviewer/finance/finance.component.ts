import { Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { UserService } from '../../../shared/services/user.service';
import { InterviewerService } from '../interviewer.service';
import { CommonService } from '../../../shared/services/common.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-finance',
  templateUrl: './finance.component.html',
  styleUrl: './finance.component.scss'
})
export class FinanceComponent {

  filterForm: FormGroup = new FormGroup({})

  selectDate: string = '';
  
  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
  ];

  loginData: any;

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private toastService: MessageService,
    private commonService: CommonService,
    private interviewerService: InterviewerService
  ){

  }

  ngOnInit(){
    this.loginData = this.userService.getLoginData();
    this.buildForm()
  }

  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [''],
      pageOffSet: [1],
      pageSize: [10],
      sortBy: [true],
      bulkAction: ['Reschedule'],
      interviewStatus: [ []],
      minDate: [],
      maxDate: [],
      companyID: [Number(this.loginData.user.companyID)],
      userID: [Number(this.loginData.user.userID)]
    })
    console.log(this.filterForm.value);

  }

  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1)
    // this.fetchAllInterviews()
  }

  onClearFilterClick() {
    this.selectDate = '';
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    // this.typesTemp = ''
    // this.statusTemp = ''
    // this.roundTemp = ''
    // this.searchType('')
    // this.searchRound('')
    // this.searchStatus('')
    // this.fetchAllInterviews()
  }

  onChangeDate() {
    this.selectDate = '';
  }

  onChangeSelectDate(event: any) {
    if (event.value === 'Last 7 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 7); // Set minDate to 7 days ago
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 30 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30); // Set minDate to 30 days ago
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 3 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3); // Set minDate to 3 months ago
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 6 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6); // Set minDate to 6 months ago
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 12 months') {
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1); // Set minDate to 1 year ago
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    }
  }
}
