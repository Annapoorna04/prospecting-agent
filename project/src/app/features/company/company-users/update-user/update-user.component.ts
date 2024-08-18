import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompanyService } from '../../services/company.service';
import { CompanyFeatures } from '../../models/company.model';
import { UserService } from '../../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'hb-update-user',
  templateUrl: './update-user.component.html',
  styleUrl: './update-user.component.scss'
})
export class UpdateUserComponent implements OnInit {

  statusValue: any;
  companyFeatures: any[] = [];
  selectedValue: any = []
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

  fetchedId: number | null = null
  loginData: any
  allRoles: any
  userData: any;

  constructor(
    private route: ActivatedRoute,  
    private router: Router,
    public companyService: CompanyService,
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
  featuresList: any = []
  cloneRolePrevilage: any;
  clonedUserRoles: any;
  ngOnInit(): void {
    this.loadingService.showLoading()
    if (this.fetchedId) {
      this.companyService.getcompanyuserdetails(this.fetchedId).subscribe({
        next: (res: any) => {
          if (res.success) {
            this.loadingService.hideLoading();
            this.userData = res.data;
            this.clonedUserRoles = this.userData.companyUserRoles.map((item: any) => item.companyUserRoleID);
            this.userData.companyUserRoles = this.userData?.companyUserRoles?.map((e: any) => {
              return e?.companyUserRoleID
            })
            console.log(this.userData.companyUserRoles);
            this.cloneRolePrevilage = this.userData.companyUserActivities.map((item: any) => ({
              featureID: item.featureID,
              companyActivityId: item.companyActivityId
            }));
            console.log('cloned/', this.cloneRolePrevilage)



            console.log(this.clonedUserRoles);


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

    // this.companyService.getallcompanyfeatures().subscribe({
    //   next: (res: any) => {
    //     this.companyFeatures = res.data;
    //     this.companyFeatures.forEach((feature: any) => {
    //       feature.activity = '';
    //     })
    //   }, error: (err: Error) => {
    //     this.toastService.add({
    //       severity: 'error',
    //       summary: 'Error - User Update',
    //       detail: this.userService.getErrorMassage()
    //     });
    //   }
    // })

    this.companyService.getallrolesandprivilege(this.loginData.companyID).subscribe({
      next: (res: any) => {
        this.allRoles = res.data
        this.fetchPrivilageList()
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - User Update',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  fetchPrivilageList() {
    this.loadingService.showLoading()
    this.companyService.getallcompanyfeaturesActivity().subscribe((e: any) => {
      this.featuresList = e.data
      this.featuresList = this.featuresList.map((e: any) => {
        let fo = { ...e }
        fo.privilage = []
        return fo
      })


      ////// if companyUserActivities is empty

      if (!this.userData?.companyUserActivities || this.userData?.companyUserActivities?.length == 0) {
        let selectedRoles: any = [];
        this.userData?.companyUserRoles.forEach((id: any) => {
          let role = this.allRoles.find((e: any) => e?.companyRoleID === id);
          if (role) {
            selectedRoles.push(role);
          }
        });
        selectedRoles.forEach((e: any) => {
          e?.featurePrivilegeList.forEach((data: any) => {
            let ind = this.featuresList.findIndex((dat: any) => dat?.companyFeatureId == data?.featureID)
            if (ind != -1) {
              if (!this.featuresList[ind].privilage.includes(data.companyActivityId)) {
                this.featuresList[ind].privilage.push(data.companyActivityId);
              }
            }
          })
        })
      } else {
        this.userData?.companyUserActivities.forEach((e: any) => {
          let ind = this.featuresList.findIndex((dat: any) => dat?.companyFeatureId == e?.featureID)
          if (ind != -1) {
            if (!this.featuresList[ind].privilage.includes(e.companyActivityId)) {
              this.featuresList[ind].privilage.push(e.companyActivityId);
            }
          }
        })
      }

      console.log(this.featuresList);



      ////// if companyUserActivities is not empty


      this.loadingService.hideLoading()
    })
  }

  checkNoAccessTableData(e: any, val: any) {
    // console.log(e);
    // console.log(val);

    if (e?.itemValue?.companyActivityName == 'No Access') {
      val.privilage = [e?.itemValue?.companyActivityId]
    } else {
      let noAccessIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'No Access');

      let createIndex: any
      if (val?.companyFeatureName == 'Job Posting') {
        // createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'Job Create');
        if (noAccessIndex !== -1) {
          noAccessIndex = val.featuresActivities[noAccessIndex]?.companyActivityId
          val.privilage = val.privilage.filter((id: any) => id !== noAccessIndex);
        }
      }

      if (val?.companyFeatureName == 'User Management' || val?.companyFeatureName == 'Job Seeker Management ' || val?.companyFeatureName == 'Company Interview' || val?.companyFeatureName == 'Accounts/Billings') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'View');
      }

      if (val?.companyFeatureName == 'Interviewer Management') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'Freelancer');
      }
      // console.log(createIndex);


      const newActivityId = val.featuresActivities[createIndex].companyActivityId;
      if (!val.privilage.includes(newActivityId)) {
        val.privilage.push(newActivityId);
      }

      if (noAccessIndex !== -1) {
        noAccessIndex = val.featuresActivities[noAccessIndex]?.companyActivityId
        val.privilage = val.privilage.filter((id: any) => id !== noAccessIndex);
      }
    }

  }

  onUpdateUser() {

    for (let e of this.featuresList) {
      if (e?.privilage.length === 0) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Update User',
          detail: 'Please enter all the fields!'
        });
        return;
      }
    }
    console.log(this.userData);

    if (this.userData.firstName == '' || this.userData.lastName == '' || this.userData.companyUserRoles.length < 1) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Update User',
        detail: 'Please enter all the fields!'
      })
      return;
    }


    // console.log('compare', this.compareData(this.cloneRolePrevilage, this.getUserPrivilage()))
    // console.log('compareroles', this.compareData(this.clonedUserRoles, this.userData.companyUserRoles))
    // console.log(this.userData)

    let isValueChange: boolean = this.userData?.isPrivilegeModified ? true : false;

    if (!this.compareData(this.cloneRolePrevilage, this.getUserPrivilage()) || !this.compareData(this.clonedUserRoles, this.userData.companyUserRoles)) {
      isValueChange = !this?.userRoleChanged ? true : false
      if (this.userRoleChanged) {
        if (!this.compareData(this.newUserPrivilage, this.getUserPrivilage())) {
          isValueChange = true
        } else {
          isValueChange = false
        }
      }
    }

    // console.log(this.preparePayload(isValueChange));
    // return

    this.loadingService.showLoading();
    this.companyService.updatecompanyuser(this.preparePayload(isValueChange)).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.router.navigate(['/company/users']);
          setTimeout(() => {
            if (this.loginData.email != this.userData?.email) {
              this.toastService.add({
                severity: 'success',
                summary: 'Success - User Update',
                detail: 'User details successfully updated!'
              });
            }
            if (this.loginData.email == this.userData?.email) {
              this.toastService.add({
                severity: 'success',
                summary: 'Success - Privilage Update',
                detail: 'Please login again.'
              });
            }
          })

          if (this.loginData.email == this.userData?.email) {
            setTimeout(() => {
              this.userService.clearLoginUser();
              setTimeout(() => {
                this.router.navigateByUrl('login/company');
              }, 100)
            }, 2000)
          }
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

  preparePayload(isValueChange: boolean) {
    let companyUserActivitiesModel = this.getUserPrivilage()
    let companyRoleIDs = this.userData.companyUserRoles;
    let firstName = this.userData.firstName;
    let lastName = this.userData.lastName;
    let userID = Number(this.fetchedId);
    let status = this.userData.isActive;
    let modifiedBy = this.loginData.email;
    let IsPrivilegeModified = isValueChange;
    return {
      companyUserActivitiesModel,
      companyRoleIDs,
      firstName,
      lastName,
      userID,
      status,
      modifiedBy,
      IsPrivilegeModified
    }
  }

  getUserPrivilage() {
    let temp: any = []
    this.featuresList.forEach((e: any) => {
      if (e?.privilage.length > 0) {
        e?.privilage.forEach((innere: any) => {
          let fo: any = {}
          fo.featureID = e?.companyFeatureId
          fo.companyActivityId = innere
          temp.push(fo)
        })
      }
    })
    return temp
  }

  getFeatureName(id: number) {
    return this.companyFeatures.find((feature: any) => feature?.featureID === id)?.featureName;
  }

  userRoleChanged = false
  newUserPrivilage: any

  onRoleClick(id: number) {
    if (this.clonedUserRoles?.length <= 1 ? (this.userData.companyUserRoles.length == 1 && this.userData.companyUserRoles[0] != this.clonedUserRoles[0]) : this.userData.companyUserRoles.length == 1) {
      this.userRoleChanged = true
    } else {
      this.userRoleChanged = false
    }

    this.featuresList.forEach((e: any) => {
      e.privilage = []
    })

    let selectedRoles: any = [];
    this.userData?.companyUserRoles.forEach((id: any) => {
      let role = this.allRoles.find((e: any) => e?.companyRoleID === id);
      if (role) {
        selectedRoles.push(role);
      }
    });
    selectedRoles.forEach((e: any) => {
      e?.featurePrivilegeList.forEach((data: any) => {
        let ind = this.featuresList.findIndex((dat: any) => dat?.companyFeatureId == data?.featureID)
        if (ind != -1) {
          if (!this.featuresList[ind].privilage.includes(data.companyActivityId)) {
            this.featuresList[ind].privilage.push(data.companyActivityId);
          }
        }
      })
    })

    this.featuresList.forEach((e: any) => {
      if (e?.privilage.length > 1) {
        let noaccessInd = e?.featuresActivities?.find((dat: any) => dat.companyActivityName == 'No Access');
        if (noaccessInd) {
          e.privilage = e.privilage.filter((daat: any) => {
            return daat != noaccessInd.companyActivityId;
          });
        }
      }
    });

    if (this.userRoleChanged) {
      this.newUserPrivilage = JSON.parse(JSON.stringify(this.getUserPrivilage()))
    }

    // this.companyService.getprivilegeforroles(this.userData.companyUserRoleIDs).subscribe({
    //   next: (res: any) => {
    //     console.log(res)
    //     // const allFeaturePrivileges = res.data.flatMap((role: any) => role.featurePrivileges);
    //     // const mergedPrivileges = allFeaturePrivileges.reduce((acc: { [x: string]: any; }, privilege: { featureID: any; activity: any; }) => {
    //     //   const { featureID, activity } = privilege;
    //     //   if (!acc[featureID] || this.activityHierarchy[activity] > this.activityHierarchy[acc[featureID].activity]) {
    //     //     acc[featureID] = privilege;
    //     //   }
    //     //   return acc;
    //     // }, {});
    //     // const mergedPrivilegesArray = Object.values(mergedPrivileges);
    //     // this.userData.companyUserActivities = mergedPrivilegesArray
    //     // console.log(mergedPrivilegesArray)
    //   }, error: (err: Error) => {
    //     this.userData.companyUserActivities.forEach((feature: any) => {
    //       feature.activity = ''
    //     })
    //   }
    // })
  }

  compareData(arr1: any, arr2: any) {
    // Step 1: Check if lengths are the same
    if (arr1.length !== arr2.length) {
      return false;
    }

    // Step 2: Sort the arrays by stringified version of objects
    const sortedArr1 = arr1.slice().sort((a: any, b: any) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b))
    );
    const sortedArr2 = arr2.slice().sort((a: any, b: any) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b))
    );

    // Step 3: Compare each element
    for (let i = 0; i < sortedArr1.length; i++) {
      if (JSON.stringify(sortedArr1[i]) !== JSON.stringify(sortedArr2[i])) {
        return false; // Found a difference
      }
    }

    return true; // Arrays are equal
  }

}
