import { Component } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { ICountry } from '../../../../shared/models/master-data.model';
import { IAppState } from '../../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectCountries } from '../../../../core/store/master-data/master-data.selectors';

@Component({
  selector: 'hb-add-enterprice-plan',
  templateUrl: './add-enterprice-plan.component.html',
  styleUrl: './add-enterprice-plan.component.scss'
})
export class AddEnterpricePlanComponent {
  countryTypes: ICountry[] | any = []
  showAddForm = false;
  addEnterpriseFormGroup!: FormGroup;
  serviceOptions: { serviceId: number; serviceName: string }[] = [
    { serviceId: 1, serviceName: 'Ebot - Video-Keystroke Monitoring' },
    { serviceId: 2, serviceName: 'In-Person External Interview' },
    { serviceId: 3, serviceName: 'Online Technical Assessment' }
  ];
  ExternalInterviewer: boolean = false;

  constructor(
    private loadingService: LoadingSpinnerService,
    private store: Store<IAppState>,
    private fb: FormBuilder,
  ) { }

  ngOnInit() {
    this.addEnterpriseFormGroup = this.fb.group({
      servicesArray: this.fb.array([this.createServiceGroup()])
    });
    this.store.select(selectCountries).subscribe(countries => {
      this.countryTypes = countries
    })
  }

  get servicesArray(): FormArray {
    return this.addEnterpriseFormGroup.get('servicesArray') as FormArray
  }

  createServiceGroup(): FormGroup {
    return this.fb.group({
      service: [null, Validators.required],  
      discount: [0, [Validators.min(0), Validators.max(100)]], 
      point: [25, Validators.min(1)]
    });
  }

  addService(): void {
    this.servicesArray.push(this.createServiceGroup());
  }

  removeService(index: number): void {
    if (this.servicesArray.length > 1) {
      this.servicesArray.removeAt(index);
    }
  }

  enterpriseFormGroup = new FormGroup({
    service: new FormControl('', Validators.required),
    serviceStartDate: new FormControl('', Validators.required),
    serviceEndDate: new FormControl('', Validators.required),
    description: new FormControl('', Validators.required),
    country: new FormControl([], Validators.required),
    discount: new FormControl([], Validators.required),
    services: new FormControl([], Validators.required),

  })
  
  onBack() {
    window.history.back();
  }








}
