import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ICountry } from '../../../../shared/models/master-data.model';
import { IAppState } from '../../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectCountries } from '../../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { SuperAdminServiceService } from '../../super-admin-service.service';


@Component({
  selector: 'hb-add-manage-service',
  templateUrl: './add-manage-service.component.html',
  styleUrl: './add-manage-service.component.scss'
})
export class AddManageServiceComponent {

  manageServiceFormGroup = new FormGroup({
    providedServiceName: new FormControl('', Validators.required),
    deductionPoints: new FormControl('', Validators.required),
    startDate: new FormControl('', Validators.required),
    endDate: new FormControl([], Validators.required),
    countryID: new FormControl([], Validators.required),
    description: new FormControl('', Validators.required),
    serviceCategoryID: new FormControl('', Validators.required),
    isActive: new FormControl(false, Validators.required),
    createdBy: new FormControl('', Validators.required),
    providedServiceID: new FormControl('')
  }) as any;

  serviceOptions: { serviceId: number; serviceName: string }[] = [
    { serviceId: 1, serviceName: 'Ebot - Video-Keystroke Monitoring' },
    { serviceId: 2, serviceName: 'In-Person External Interview' },
    { serviceId: 3, serviceName: 'Online Technical Assessment' }
  ];

  countryTypes: ICountry[] | any = []
  isActive: boolean = false;
  serviceCatList: any[] = [];
  editPage: boolean = false;
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private activatedRoute: ActivatedRoute,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private superAdminService: SuperAdminServiceService,
  ) {

  }

  ngOnInit(): void {
    this.store.select(selectCountries).subscribe(countries => {
      this.countryTypes = countries
    })

    this.getServiceCatList();
    this.activatedRoute.paramMap.subscribe((e: any) => {
      if (e.params.id) {
        // this.interviewId = e.params.id
        this.editPage = true;
        this.getDataForEdit(e.params.id)
      } else {
        this.editPage = false;
      }
    })
  }

  getDataForEdit(id: number){
    this.loadingService.showLoading();
    this.superAdminService.getprovidedservicebyid(id).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading()
        this.manageServiceFormGroup.patchValue({
          providedServiceName: res.data.providedServiceName,
          deductionPoints: res.data.deductionPoints,
          startDate: new Date(res.data.startDate),
          endDate: new Date(res.data.endDate),
          countryID: res.data.countryID,
          description: res.data.description,
          serviceCategoryID: res.data.serviceCategoryID,
          isActive: res.data.isActive,
          createdBy: res.data.createdBy,
          providedServiceID: res.data.providedServiceID
        })
        this.isActive = res.data.isActive;
      }, error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: err.error.message
        });
      }
    })
  }

  getServiceCatList() {
    this.superAdminService.getservicecategory().subscribe({
      next: (res: any) => {
        this.serviceCatList = res.data
      }, error: (err) => {

      }
    })
  }

  onBack() {
    window.history.back();
  }

  onStatusChange(event: boolean) {
    this.manageServiceFormGroup.patchValue({
      isActive: event
    })
  }

  submit() {
    console.log(this.manageServiceFormGroup.value)
    this.loadingService.showLoading();
    if(this.editPage){
      this.editService();
    } else {
      this.addNewService();
    }
    
  }

  addNewService(){
    this.superAdminService.addnewprovidedservice(this.manageServiceFormGroup.value).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        setTimeout(() => {
          this.toastService.add({ 
            severity: 'success', 
            summary: 'Success', 
            detail: res.message 
          });
        })
        this.router.navigateByUrl('/superAdmin/manage-service');
      }, error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({ 
          severity: 'error', 
          summary: 'Error', 
          detail: err.error.message 
        });
      }
    })
  }

  editService(){
    this.superAdminService.updateprovidedservice(this.manageServiceFormGroup.value).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.router.navigate(['/superAdmin/manage-service']);
        setTimeout(() => {
          this.toastService.add({ 
            severity: 'success', 
            summary: 'Success', 
            detail: res.message 
          });
        })
      }, error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({ 
          severity: 'error', 
          summary: 'Error', 
          detail: err.error.message 
        });
      }
    })
  }

}
