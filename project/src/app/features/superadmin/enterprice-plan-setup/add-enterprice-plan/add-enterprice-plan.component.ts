import { Component } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { ICountry } from '../../../../shared/models/master-data.model';
import { IAppState } from '../../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectCountries } from '../../../../core/store/master-data/master-data.selectors';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { Nullable } from 'primeng/ts-helpers';

@Component({
  selector: 'hb-add-enterprice-plan',
  templateUrl: './add-enterprice-plan.component.html',
  styleUrl: './add-enterprice-plan.component.scss'
})
export class AddEnterpricePlanComponent {
  countryTypes: ICountry[] | any = []
  showAddForm = false;
  addEnterpriseFormGroup!: FormGroup;
  editPage: boolean = false;
  serviceList :any[]=[];
  isActive: boolean = false;
  ExternalInterviewer: boolean = false;
  currentDate: Date = new Date();
  selectDate: string | null = null;
    constructor(
      private loadingService: LoadingSpinnerService,
      private store: Store<IAppState>,
      private fb: FormBuilder,
      private superAdminServiceService: SuperAdminServiceService,
      private toastService: MessageService,
      private router: Router,
       private activatedRoute: ActivatedRoute,
    ) { }

    ngOnInit() {
      this.addEnterpriseFormGroup = this.fb.group({
        servicesArray: this.fb.array([this.createServiceGroup()])
      });
      this.store.select(selectCountries).subscribe(countries => {
        this.countryTypes = countries
      })
      this.currentDate = this.formatDate(new Date())
      this.getServiceEnterprise();
      // this.fetchAddEnterprisePlan();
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

  fetchAddEnterprisePlan(){
    this.loadingService.showLoading();  
    this.superAdminServiceService.getAddEnterpriseService({...this.enterpriseFormGroup.value,type:'ENTERPRISE'}).subscribe({next:(res:any)=>{
      this.loadingService.hideLoading()
      setTimeout(() => {
        this.toastService.add({ 
          severity: 'success', 
          summary: 'Success', 
          detail: res.message,
          life: 5000
        });
      })
      this.router.navigateByUrl('superAdmin/enterprise-plansetup')
    },error: (err) => {
      this.loadingService.hideLoading();
      this.toastService.add({ 
        severity: 'error', 
        summary: 'Error', 
        detail: err.error.message,
        life: 5000
      });
    }
  })
  }

  editEnterprise(){
    this.superAdminServiceService.getUpdateEnterprise(this.enterpriseFormGroup.value).subscribe({next:(res:any)=>{
      this.router.navigateByUrl('superAdmin/enterprise-plansetup')
      setTimeout(() => {
        this.toastService.add({ 
          severity: 'success', 
          summary: 'Success', 
          detail: res.message,
          life: 5000
        });
      })
    }, error: (err) => {
      this.loadingService.hideLoading();
      this.toastService.add({ 
        severity: 'error', 
        summary: 'Error', 
        detail: err.error.message,
        life: 5000
      });
    }
  })
  }
  
  getDataForEdit(id:number){
    this.loadingService.showLoading();
    this.superAdminServiceService.getEnterpriseById(id).subscribe({next:(res:any)=>{
      this.loadingService.hideLoading()
      this.enterpriseFormGroup.patchValue({
          name: res.data.name,
          discount: res.data.discount,
          startDate: res?.data?.startDate ? new Date(res.data.startDate) : '',
          endDate: res?.data?.endDate ? new Date(res.data.endDate): '',
          isActive: res.data.isActive,
          countryID:res.data.countryID,
          description:res.data.description,
          subscriptionID:res.data.subscriptionID,
          pointAllocated:res.data.pointAllocated,
          amount:res.data.amount

      })
      this.isActive= res.data.isActive;
      if (res.data.providedServices && Array.isArray(res.data.providedServices)) {
        const addServicesArray = this.enterpriseFormGroup.get('addServices') as FormArray;
        addServicesArray.clear(); 
        res.data.providedServices.forEach((service: any) => {
          addServicesArray.push(this.createServiceFormGroup(service));
        });
      } 
    },
    error: (err) => {
      this.loadingService.hideLoading();
    }
  });

  }
  getServiceEnterprise (){
    this.superAdminServiceService.getServiceEnterprise().subscribe({next:(res:any)=>{
      this.serviceList = res.data 
    },
  })
  }
  createServiceGroup(): FormGroup {
    return this.fb.group({
      providedServiceID: [null, Validators.required],  
      discount: [0, [Validators.min(0), Validators.max(100)]], 
      point: [25, Validators.min(1)]
    });
  }

  addService(data:any): void {
    this.addServices.push(this.createServiceFormGroup());
  }

  removeService(index: number): void {
    if (this.addServices.length > 1) {
      this.addServices.removeAt(index);
    }
  }

  enterpriseFormGroup = new FormGroup({
    name: new FormControl('', Validators.required),
    discount: new FormControl(0, Validators.required),
    startDate: new FormControl('', [Validators.required,Validators.pattern(/[^0-9%]/g)]),
    endDate: new FormControl('', Validators.required),
    description: new FormControl('', [Validators.required, Validators.minLength(3),Validators.maxLength(350)]),
    countryID: new FormControl(0, Validators.required),
    isActive: new FormControl(false, Validators.required),
    createdBy: new FormControl('', Validators.required),
    addServices: this.fb.array([this.createServiceFormGroup()]),
    subscriptionID: new FormControl (''),
    amount : new FormControl ('',Validators.required),
    pointAllocated: new FormControl ('',Validators.required),
  }) as any;

  get addServices(): FormArray {
    return this.enterpriseFormGroup.get('addServices') as FormArray;
  }

   getFilteredServices(index: number) {
    const selectedServices = this.addServices.value
      .map((service: any) => service.providedServiceID)
      .filter((id: any) => id !== null); // Remove null values

    return this.serviceList.filter(service => !selectedServices.includes(service.providedServiceID));
  }
   createServiceFormGroup(service?:any): FormGroup {
    return this.fb.group({
      providedServiceID: [service?.providedServiceID || null, Validators.required], 
    discount: [service?.discount || null, [Validators.required, Validators.min(0), Validators.max(100)]],
    deductionPoints: [service?.deductionPoints || null, [Validators.required, Validators.min(1)]]
    });
  }
  
  onBack() {
    window.history.back();
  }

  formatDate(date: Date): Date {
    return new Date(new Date(date).getTime() -
      new Date(date).getTimezoneOffset() * 60000
    )
  }
  
  maxDateValidation(){
    if(this.enterpriseFormGroup.value?.maxJoiningDate){
      return this.enterpriseFormGroup.value?.maxJoiningDate
    } else return this.currentDate
  }

  onDateChange(){
    setTimeout(() => {
      this.selectDate = null;
      this.selectDate = '';
    })
  }

  submit(){
    this.loadingService.showLoading();
    if(this.editPage){
      this.editEnterprise();
    } else {
      this.fetchAddEnterprisePlan();
    }
  }

  onStatusChange(event:boolean){
    this.enterpriseFormGroup.patchValue({
      isActive :event
    })
    console.log(event)
  }

  limitDescriptionLength(){
    const control  = this.enterpriseFormGroup.get('description');
    if(control && control.value.length > 350){
      control.setValue(control.value.substring(0,350))
    }
  }

  // restrictDiscountInput() {
  //   const control = this.enterpriseFormGroup.get('discount');
  //   if (control) {
  //     control.setValue(control.value.replace(/[^0-9%]/g, '')); // Allow only numbers and %
  //   }
  // }  








}
