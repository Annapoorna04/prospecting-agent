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

  featuresList: any

  getRolesAndPrivileges() {
    this.loadingService.showLoading();
    this.featuresList = lastValueFrom(this.companyService.getallcompanyfeaturesActivity())

    forkJoin({
      companyFeatures: this.companyService.getallcompanyfeatures(),
      allRoles: this.companyService.getallrolesandprivilege(this.loginData.companyID),
    })
      .pipe(
        map(
          (response: {
            companyFeatures: any;
            allRoles: any;
          }) => {
            this.loadingService.hideLoading();
            console.log(this.featuresList);

            this.companyFeatures = response.companyFeatures.data.sort((a: { featureID: number; }, b: { featureID: number; }) => a.featureID - b.featureID);
            let roleData = this.companyFeatures;
            roleData.forEach((data: any) => {
              data.activity = ''
            })
            this.addRoleData = {
              featurePrivileges: roleData,
              companyRoleName: '',
              description: ''
            }
            this.allRoles = response.allRoles.data.map((role: any) => {
              return {
                ...role,
                featurePrivilegeList: role.featurePrivilegeList.sort((a: { featureID: number; }, b: { featureID: number; }) => a.featureID - b.featureID)
              };
            });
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

  customSort(event: any) {
    //console.log(event);
  }

  onPageChange(e: any) {
    //console.log(e)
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
    this.roleAddForm.reset()
  }

  addRole() {
    let addRolePayload = JSON.parse(JSON.stringify(this.addRoleData));
    if (addRolePayload.featurePrivileges.find((feature: any) => feature.activity === '') || addRolePayload.description === '' || addRolePayload.companyRoleName === '') {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Add Role',
        detail: 'Please enter all the details!'
      })
      return;
    }
    addRolePayload.featurePrivileges.forEach((feature: any) => {
      delete feature.featureName
    })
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
