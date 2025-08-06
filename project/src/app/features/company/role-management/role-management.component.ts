import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { MessageService, ConfirmationService } from 'primeng/api';
import { Subscription, debounceTime, forkJoin, lastValueFrom, map } from 'rxjs';
import { ICompany } from '../../../core/interfaces/company';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { CompanyFeatures } from '../models/company.model';
import { CompanyService } from '../services/company.service';


@Component({
  selector: 'hb-role-management',
  templateUrl: './role-management.component.html',
  styleUrl: './role-management.component.scss'
})
export class RoleManagementComponent implements OnInit {

  loginData: any = localStorage.getItem('loginData')

  rolePermissonForm: FormGroup = new FormGroup({})
  roleAddForm: FormGroup = new FormGroup({})

  constructor(
    public companyService: CompanyService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private fb: FormBuilder,
    private confirmationService: ConfirmationService,
    private userService: UserService
  ) {
    if (this.loginData)
      this.loginData = JSON.parse(this.loginData);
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
  originalRoles: any
  ngOnInit() {
    this.searchForm = this.fb.group({
      searchStr: [null],
      accessLevel: [null],
      action: [null],
      companyID: [this.loginData?.companyID],
    })

    this.obs = this.searchForm.controls['searchStr'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((searchTerm: any) => {
        this.filterRoles(searchTerm);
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
            allRoles: any;
          }) => {
            this.loadingService.hideLoading();
            this.featuresList = this.featuresList.data


            let roleTemp = response?.allRoles?.data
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
            this.filteredFeatureList.forEach((item: any) => {
              const { companyFeatureId } = item;
              restructuredData[companyFeatureId] = item;
            });
            this.filteredFeatureList = restructuredData
            this.allRoles = roleTemp
            this.originalRoles = JSON.parse(JSON.stringify(roleTemp))
          }
        )
      ).subscribe({
        next: (value: void) => {
          this.loadingService.hideLoading();
        },
        error: (error: Error) => {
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

  checkNoAccess(e: any, val: any) {
    if (e?.itemValue?.companyActivityName == 'No Access') {
      val.featurePrivileges = [e?.itemValue?.companyActivityId]
    } else {
      const noAccessIndex = val.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'No Access');
      let createIndex: any
      if (val?.companyFeatureName == 'Job Posting') {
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
    if (e?.itemValue?.companyActivityName == 'No Access') {
      val.selectedFeature = [e?.itemValue?.companyActivityId]
    } else {
      let noAccessIndex = this.filteredFeatureList[val?.companyFeatureId]?.featuresActivities.findIndex((activity: any) => activity.companyActivityName === 'No Access');

      let createIndex: any
      if (val?.companyFeatureName == 'Job Posting') {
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
    this.updateRole(val, role)
  }

  updateRole(data: any, role: any) {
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
    this.currentPage = e.page + 1
    this.rowPerpage = e.rows
  }

  accessLabelValueList = [
    { name: 'View', value: 'VIEW' },
    { name: 'Update', value: 'UPDATE' },
    { name: 'Update/Delete', value: 'UPDATE/DELETE' },
    { name: 'No Access', value: 'NO ACCESS' },
  ]

  isNoAccessSelected(featurePrivilege: any): boolean {
    if (!featurePrivilege.selectedFeature || featurePrivilege.selectedFeature.length === 0) {
      return false;
    }
    
    // Check if any of the selected features is "No Access"
    const noAccessActivity = this.filteredFeatureList[featurePrivilege.companyFeatureId]?.featuresActivities?.find(
      (activity: any) => activity.companyActivityName === 'No Access'
    );
    
    if (noAccessActivity) {
      return featurePrivilege.selectedFeature.includes(noAccessActivity.companyActivityId);
    }
    
    return false;
  }

  deleteRole(roles: any) {
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this role?',
      header: 'Confirmation',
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
            let errorMessage = this.userService.getErrorMassage();
            
            // Check if the error is related to role being assigned to users
            if (errorMessage.toLowerCase().includes('already been added') ||
                errorMessage.toLowerCase().includes('in use')) {
              errorMessage = 'Cannot delete role. This role is currently assigned to users. Please reassign or remove users from this role before deleting.';
            }
            
            this.toastService.add({
              severity: 'error',
              summary: 'Error - Delete Role',
              detail: errorMessage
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

  filterRoles(searchTerm: string) {
    if (!searchTerm || searchTerm.trim() === '') {
      this.allRoles = JSON.parse(JSON.stringify(this.originalRoles));
      return;
    }

    const filteredRoles = this.originalRoles?.filter((role: any) => {
      const roleName = role.companyRoleName?.toLowerCase() || '';
      const description = role.description?.toLowerCase() || '';
      const searchLower = searchTerm.toLowerCase();
      
      return roleName.includes(searchLower) || description.includes(searchLower);
    });

    this.allRoles = filteredRoles;
  }

  addRole() {
    const emptyPrivileges = [];
    if(this.featuresList.find((x: any) => !x.featurePrivileges)){
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Add Role',
        detail: 'Please enter all the details!'
      })
      return;
    }
    for (const feature of this.featuresList) {
      if (feature?.featurePrivileges.length === 0 || !feature?.featurePrivileges) {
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

    this.addRoleData.featurePrivileges = temp
    let addRolePayload = JSON.parse(JSON.stringify(this.addRoleData));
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
