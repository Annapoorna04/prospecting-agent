import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MessageService, ConfirmationService } from 'primeng/api';
import { Subscription, debounceTime, forkJoin, lastValueFrom, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ICompany } from '../../../core/interfaces/company';
import { IAppState } from '../../../core/store/core.state';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { CompanyFeatures } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { Router } from '@angular/router';


@Component({
  selector: 'hb-role-management',
  templateUrl: './role-management.component.html',
  styleUrl: './role-management.component.scss'
})
export class RoleManagementComponent implements OnInit {

  loginData: any = localStorage.getItem('loginData')
  userUploadTemplate: string = '';

  rolePermissonForm: FormGroup = new FormGroup({})
  roleAddForm: FormGroup = new FormGroup({})

  constructor(
    public companyService: CompanyService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    private fb: FormBuilder,
    private confirmationService: ConfirmationService,
    private userService: UserService
  ) {
    if (this.loginData)
      this.loginData = JSON.parse(this.loginData),
        this.userUploadTemplate = environment.companyProfileImg + 'exceltemplate/bulk_upload_template.xlsx';
  }

  currentCompany!: ICompany | null;
  users: any[] = []
  totalRecord: any = null
  currentPage: any = 1
  rowPerpage: any = 10
  roleAddPopup = false
  displayActionModal: boolean = false;

  searchForm: FormGroup = new FormGroup({})
  obs: Subscription = new Subscription;
  companyFeatures!: CompanyFeatures[]
  addRoleData: any = {
    featurePrivileges: [],
    companyRoleName: '',
    description: ''
  }
  allRoles: any
  ngOnInit() {
    this.searchForm = this.fb.group({
      searchStr: [null],
      accessLevel: [null],
      action: [null],
      companyID: [this.loginData?.companyID],
    })

    this.obs = this.searchForm.controls['searchStr'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
      });

    this.getRolesAndPrivileges()
  }
  featuresList: any = []
  initialFeaturesList: any = []
  filteredFeatureList: any = []
  async getRolesAndPrivileges() {
    this.loadingService.showLoading();
    this.allRoles = []
    this.featuresList = await lastValueFrom(this.companyService.getallcompanyfeaturesActivity())
    forkJoin({
      allRoles: this.companyService.getallrolesandprivilege(this.loginData.companyID),
    })
      .pipe(
        map(
          (response: {
            // companyFeatures: any;
            allRoles: any;
          }) => {
            this.loadingService.hideLoading();
            this.featuresList = this.featuresList.data


            let roleTemp = response?.allRoles?.data

            // console.log(this.featuresList);
            if (!this.featuresList) return
            let temp: any = this.transformRoles(roleTemp)

            temp.forEach((e: any) => {
              e.featuresActivities.forEach((innere: any) => {
                let ind = this.featuresList?.findIndex((data: any) => data.companyFeatureId == innere.companyFeatureId);
                if (ind > -1) {
                  innere.companyFeatureName = this.featuresList[ind].companyFeatureName;
                }
                innere.selectedFeature = []
                innere.features.forEach((dat: any) => {
                  innere.selectedFeature.push(dat?.companyActivityId)
                })
              });
            });

            roleTemp = temp
            this.initialFeaturesList = JSON.parse(JSON.stringify(this.featuresList))
            this.filteredFeatureList = JSON.parse(JSON.stringify(this.featuresList))

            let restructuredData: any = {}
            console.log(roleTemp);

            roleTemp.forEach((e: any) => {
              e?.featuresActivities.sort((a: any, b: any) => a?.companyFeatureId - b?.companyFeatureId)
            })

            this.filteredFeatureList.forEach((item: any) => {
              const { companyFeatureId } = item;
              if (!restructuredData[companyFeatureId]) {
                restructuredData[companyFeatureId] = [];
              }
              restructuredData[companyFeatureId].push(item);
            });
            const restructuredArray = Object.keys(restructuredData).map(key => ({
              [key]: restructuredData[key]
            }));

            this.filteredFeatureList.forEach((item: any) => {
              const { companyFeatureId } = item;
              restructuredData[companyFeatureId] = item;
            });
            this.filteredFeatureList = restructuredData
            // console.log(this.filteredFeatureList);


            // this.companyFeatures = response.companyFeatures.data.sort((a: { featureID: number; }, b: { featureID: number; }) => a.featureID - b.featureID);
            // let roleData = this.companyFeatures;
            // roleData.forEach((data: any) => {
            //   data.activity = ''
            // })
            // this.addRoleData = {
            //   featurePrivileges: roleData,
            //   companyRoleName: '',
            //   description: ''
            // }
            // this.allRoles = response.allRoles.data.map((role: any) => {
            //   return {
            //     ...role,
            //     featurePrivilegeList: role.featurePrivilegeList.sort((a: { featureID: number; }, b: { featureID: number; }) => a.featureID - b.featureID)
            //   };
            // });
            this.allRoles = roleTemp
          }
        )
      ).subscribe({
        next: (value: void) => {
          this.loadingService.hideLoading();
        },
        error: (error: Error) => {
          console.log(error);

          this.toastService.add({
            summary: 'Error - User Roles',
            severity: 'error',
            detail: this.userService.getErrorMassage(),
          });
          this.loadingService.hideLoading();
        }
      });
  }

  getFeatureValueList(id: any) {
    let temp = JSON.parse(JSON.stringify(this.featuresList))
    temp = temp.filter((e: any) => {
      return e?.companyFeatureId == id
    })
    return temp[0]?.featuresActivities
  }

  transformRoles(roles: any[]): any[] {
    const transformedRoles: any[] = [];

    roles.forEach(role => {
      const privilegeMap: Map<number, any[]> = new Map();

      role.featurePrivilegeList.forEach((privilege: any) => {
        const { featureID, companyActivityId, activity } = privilege;

        if (!privilegeMap.has(featureID)) {
          privilegeMap.set(featureID, []);
        }

        const featurePrivileges = privilegeMap.get(featureID)!;

        featurePrivileges.push({
          companyActivityId,
          companyActivityName: activity
        });
      });

      const featureGroups = Array.from(privilegeMap.entries()).map(([featureID, activities]) => ({
        companyFeatureId: featureID,
        features: activities
      }));

      transformedRoles.push({
        associatedUsers: role.associatedUsers,
        companyRoleID: role.companyRoleID,
        companyRoleName: role.companyRoleName,
        description: role.description,
        featuresActivities: featureGroups,
      });
    });

    return transformedRoles;
  }



  customSort(event: any) {
    console.log(event);
  }

  checkNoAccess(e: any, val: any) {
    // console.log(e);
    // console.log(val);

    if (e?.itemValue?.companyActivityName == 'No Access') {
      val.featurePrivileges = [e?.itemValue?.companyActivityId]
    } else {
      const noAccessIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'No Access');
      let createIndex: any
      if (val?.companyFeatureName == 'Job Posting') {
        // createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'Job Create');
        if (noAccessIndex !== -1) {
          const noAccessId = val.featuresActivities[noAccessIndex].companyActivityId;
          val.featurePrivileges = val.featurePrivileges.filter((id: any) => id !== noAccessId);
        }
      }

      if (val?.companyFeatureName == 'User Management' || val?.companyFeatureName == 'Job Seeker Management ' || val?.companyFeatureName == 'Company Interview' || val?.companyFeatureName == 'Accounts/Billings') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'View');
      }

      if (val?.companyFeatureName == 'Interviewer Management') {
        createIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'Freelancer');
      }

      const newActivityId = val.featuresActivities[createIndex].companyActivityId;
      if (!val.featurePrivileges.includes(newActivityId)) {
        val.featurePrivileges.push(newActivityId);
      }

      if (noAccessIndex !== -1) {
        const noAccessId = val.featuresActivities[noAccessIndex].companyActivityId;
        val.featurePrivileges = val.featurePrivileges.filter((id: any) => id !== noAccessId);
      }
    }
  }

  checkNoAccessTableData(e: any, val: any, role: any) {
    // console.log(e);
    console.log(val);
    // console.log(this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities);


    if (e?.itemValue?.companyActivityName == 'No Access') {
      val.selectedFeature = [e?.itemValue?.companyActivityId]
    } else {
      let noAccessIndex = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'No Access');

      let createIndex: any
      if (val?.companyFeatureName == 'Job Posting') {
        // createIndex = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'Job Create');
        if (noAccessIndex !== -1) {
          noAccessIndex = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities[noAccessIndex].companyActivityId
          val.selectedFeature = val.selectedFeature.filter((id: any) => id !== noAccessIndex);
        }
      }

      if (val?.companyFeatureName == 'User Management' || val?.companyFeatureName == 'Job Seeker Management ' || val?.companyFeatureName == 'Company Interview' || val?.companyFeatureName == 'Accounts/Billings') {
        createIndex = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'View');
      }

      if (val?.companyFeatureName == 'Interviewer Management') {
        createIndex = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'Freelancer');
      }

      const newActivityId = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities[createIndex]?.companyActivityId;
      if (!val.selectedFeature.includes(newActivityId)) {
        val.selectedFeature.push(newActivityId);
      }

      if (noAccessIndex !== -1) {
        noAccessIndex = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities[noAccessIndex]?.companyActivityId
        val.selectedFeature = val.selectedFeature.filter((id: any) => id !== noAccessIndex);
      }
    }
    // console.log(val);

    this.updateRole(val, role)
  }

  updateRole(data: any, role: any) {
    // console.log(data);
    // console.log(role);

    let formObject: any = {}
    formObject.companyRoleID = role?.companyRoleID
    formObject.featureID = data?.companyFeatureId
    formObject.companyActivityIds = data?.selectedFeature
    formObject.updatedBy = this.loginData.email;

    this.loadingService.showLoading();
    this.companyService.updatecompanyroleprivileges(formObject).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Success - User Roles',
            severity: 'success',
            detail: 'Role updated successfully!',
          });
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - User Roles',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
        this.getRolesAndPrivileges();
      }
    })
  }

  onPageChange(e: any) {
    console.log(e)
    this.currentPage = e.page + 1
    this.rowPerpage = e.rows
  }

  accessLabelValueList = [
    { name: 'View', value: 'VIEW' },
    { name: 'Update', value: 'UPDATE' },
    { name: 'Update/Delete', value: 'UPDATE/DELETE' },
    { name: 'No Access', value: 'NO ACCESS' },
  ]

  deleteRole(roles: any) {

    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this role?',
      header: 'Confirmation',
      icon: 'pi pi-info-circle',
      accept: () => {
        this.loadingService.showLoading();
        this.companyService.deletecompanyroles(roles.companyRoleID).subscribe({
          next: (res: any) => {
            if (res.success) {
              this.loadingService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Success - Delete Role',
                detail: 'Roles deleted successfully!'
              })
            }
            this.getRolesAndPrivileges();
          }, error: (err: Error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error - Delete Role',
              detail: this.userService.getErrorMassage()
            })
          }
        })
      },
      reject: () => {
      }
    })
  }

  onRoleChange(featurePrivilege: any, roles: any) {
    let updatePayload = featurePrivilege
    updatePayload.companyRoleID = roles.companyRoleID
    updatePayload.updatedBy = this.loginData.email;
    this.loadingService.showLoading();
    this.companyService.updatecompanyroleprivileges(updatePayload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Success - User Roles',
            severity: 'success',
            detail: 'Role updated successfully!',
          });
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - User Roles',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
        this.getRolesAndPrivileges();
      }
    })
  }

  closeRoleAddPopup() {
    this.roleAddPopup = false
    this.featuresList = JSON.parse(JSON.stringify(this.initialFeaturesList))
    this.addRoleData.name = ''
    this.addRoleData.description = ''
    this.roleAddForm.reset()
    setTimeout(() => {
      this.ngOnInit()
    }, 100)
  }

  addRole() {

    // console.log(this.featuresList);
    const emptyPrivileges = [];
    for (const feature of this.featuresList) {
      if (feature.featurePrivileges.length === 0) {
        emptyPrivileges.push(feature);
      }
    }
    if (emptyPrivileges.length > 1 || this.addRoleData.description === '' || this.addRoleData.companyRoleName === '') {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Add Role',
        detail: 'Please enter all the details!'
      })
      return;
    }
    let temp: any = []
    this.featuresList.forEach((e: any) => {
      e?.featurePrivileges.forEach((innere: any) => {
        let fo: any = {}
        fo.companyActivityId = innere
        fo.featureID = e.companyFeatureId
        temp.push(fo)
      })
    })

    // console.log(temp);
    this.addRoleData.featurePrivileges = temp

    // return
    let addRolePayload = JSON.parse(JSON.stringify(this.addRoleData));
    // if (addRolePayload.featurePrivileges.find((feature: any) => feature.activity === '') || addRolePayload.description === '' || addRolePayload.companyRoleName === '') {
    //   this.toastService.add({
    //     severity: 'error',
    //     summary: 'Error - Add Role',
    //     detail: 'Please enter all the details!'
    //   })
    //   return;
    // }
    // addRolePayload.featurePrivileges.forEach((feature: any) => {
    //   delete feature.featureName
    // })
    addRolePayload.companyID = this.loginData.companyID;
    this.loadingService.showLoading()
    this.companyService.addcompanyrole(addRolePayload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.getRolesAndPrivileges();
          this.roleAddPopup = false;
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Add Role',
            detail: 'Role added successfully!'
          })
        }

      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Add Role',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

}
