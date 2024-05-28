import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'hb-update-user',
  templateUrl: './update-user.component.html',
  styleUrl: './update-user.component.scss'
})
export class UpdateUserComponent implements OnInit {

  statusValue: any

  roleList = [
    { name: 'Hiring Manager', value: 'Hiring_Manager' },
    { name: 'Company Admin', value: 'COMPANY_ADMIN' },
    { name: 'Scheduling', value: 'Scheduling' },
    { name: 'Interviewer', value: 'Interviewer' },
    { name: 'User', value: 'COMPANY_USER' },
    { name: 'Recruitment', value: 'Recruitment' }
  ]

  accessLabelValueList = [
    { name: 'View', value: 'VIEW' },
    { name: 'Update', value: 'UPDATE' },
    { name: 'Update/Delete', value: 'Update/Delete' },
    { name: 'No Access', value: 'NoAccess' },
  ]

  userUpdateForm = new FormGroup({
    designation: new FormControl(''),
    email: new FormControl(''),
    firstName: new FormControl(''),
    isActive: new FormControl(''),
    isApproved: new FormControl(''),
    lastName: new FormControl(''),
    mobile: new FormControl(''),
    roleName: new FormControl(''),
    userID: new FormControl(''),
    isDeleted: new FormControl(''),
    isRejected: new FormControl(''),
    isVerified: new FormControl(''),
    jobPostAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
    userManagementAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
    userInterviewAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
    companyInterviewAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
    accountAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
    setAvailibilityAccessLabel: new FormControl('NoAccess', { validators: [Validators.required] }),
  })

  fetchedId: any
  fetchedData: any
  // userUpdateForm: FormGroup = new FormGroup({})

  constructor(
    private route: ActivatedRoute,
    private fb: FormBuilder
  ) {
    this.route.queryParams.subscribe((params: any) => {
      this.fetchedData = JSON.parse(params.data)
      //console.log(this.fetchedData);

    })

    this.route.params.subscribe((params: any) => {
      this.fetchedId = params.id
    })
  }

  ngOnInit(): void {
    this.userUpdateForm.patchValue(this.fetchedData)
    //console.log(this.userUpdateForm)
  }

}
