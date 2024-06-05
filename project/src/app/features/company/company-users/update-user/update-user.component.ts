import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompanyService } from '../../services/company.service';
import { CompanyFeatures } from '../../models/company.model';
import { UserService } from '../../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-update-user',
  templateUrl: './update-user.component.html',
  styleUrl: './update-user.component.scss'
})
export class UpdateUserComponent implements OnInit {

  statusValue: any;
  companyFeatures: any[] = [];

  accessLabelValueList = [
    { name: 'View', value: 'VIEW' },
    { name: 'Update', value: 'UPDATE' },
    { name: 'Update/Delete', value: 'UPDATE/DELETE' },
    { name: 'No Access', value: 'NO ACCESS' },
  ]

  activityHierarchy: any = {
    "UPDATE/DELETE": 3,
    "UPDATE": 2,
    "VIEW": 1,
    "NO ACCESS": 0
  };

  fetchedId: number | null  = null
  loginData: any
  allRoles: any
  userData:any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private companyService: CompanyService,
    private userService: UserService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService
  ) {

    this.loginData = this.userService.getLoginData();

    this.route.params.subscribe((params: any) => {
      this.fetchedId = params.id
    })
    this.userData = {
      firstName: ''
    }
  }

  ngOnInit(): void {
    this.loadingService.showLoading()
    if(this.fetchedId){
      this.companyService.getcompanyuserdetails(this.fetchedId).subscribe({
        next: (res: any) => { 
          if(res.success) {
            this.loadingService.hideLoading();
            this.userData = res.data;
          }
        }, error: (err: Error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error - User Update',
            detail: this.userService.getErrorMassage()
          });
        }
      })
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - User Update',
        detail: "User ID not found!",
      });
    }
    
    this.companyService.getallcompanyfeatures().subscribe({
      next: (res: any) => {
        this.companyFeatures = res.data;
        this.companyFeatures.forEach((feature: any) => {
          feature.activity = '';
        })
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    })

    this.companyService.getallrolesandprivilege(this.loginData.companyID).subscribe({
      next: (res: any) => {
        this.allRoles = res.data
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  onUpdateUser(){
    if(this.userData.firstName == '' || this.userData.lastName == '' || this.userData.companyUserRoleIDs.length < 1){
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Update User',
        detail: 'Please enter all the fields!'
      })
      return;
    }
    this.loadingService.showLoading();
    this.companyService.updatecompanyuser(this.preparePayload()).subscribe({
      next: (res: any) => {
        if(res.success) {
          this.loadingService.hideLoading();
          this.router.navigate(['/company/users']);
          setTimeout(() => {
            this.toastService.add({
              severity: 'success',
              summary: 'Success - User Update',
              detail: 'User details successfully updated!'
            });
          })
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  preparePayload(){
    let companyUserActivitiesModel = this.userData.companyUserActivities;
    let companyRoleIDs = this.userData.companyUserRoleIDs;
    let firstName = this.userData.firstName;
    let lastName = this.userData.lastName;
    let userID = Number(this.fetchedId);
    let status = this.userData.isActive;
    let modifiedBy = this.loginData.email
    return {
      companyUserActivitiesModel,
      companyRoleIDs,
      firstName,
      lastName,
      userID,
      status,
      modifiedBy
    }
  }

  getFeatureName(id: number){
    return this.companyFeatures.find((feature: any) => feature?.featureID === id)?.featureName;
  }

  onRoleClick(id: number){
    this.companyService.getprivilegeforroles(this.userData.companyUserRoleIDs).subscribe({
      next: (res: any) => {
        console.log(res)
        const allFeaturePrivileges = res.data.flatMap((role: any) => role.featurePrivileges);
        const mergedPrivileges = allFeaturePrivileges.reduce((acc: { [x: string]: any; }, privilege: { featureID: any; activity: any; }) => {
          const { featureID, activity } = privilege;
          if (!acc[featureID] || this.activityHierarchy[activity] > this.activityHierarchy[acc[featureID].activity]) {
            acc[featureID] = privilege;
          }
          return acc;
        }, {});
        const mergedPrivilegesArray = Object.values(mergedPrivileges);
        this.userData.companyUserActivities = mergedPrivilegesArray
        console.log(mergedPrivilegesArray)
      }, error: (err: Error) => {
        this.userData.companyUserActivities.forEach((feature: any) => {
          feature.activity = ''
        })
      }
    })
  }

}
