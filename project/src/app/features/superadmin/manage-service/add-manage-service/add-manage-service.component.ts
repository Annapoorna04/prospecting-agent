import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { graphic } from 'echarts';
import { ICountry } from '../../../../shared/models/master-data.model';
import { IAppState } from '../../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectCountries } from '../../../../core/store/master-data/master-data.selectors';
<<<<<<< HEAD
=======
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
>>>>>>> 7c4f0a6e14310cfff0a7264fb83ea72e761db4a5


@Component({
  selector: 'hb-add-manage-service',
  templateUrl: './add-manage-service.component.html',
  styleUrl: './add-manage-service.component.scss'
})
export class AddManageServiceComponent {
  manageService!: FormGroup;
  serviceOptions: { serviceId: number; serviceName: string }[] = [
    { serviceId: 1, serviceName: 'Ebot - Video-Keystroke Monitoring' },
    { serviceId: 2, serviceName: 'In-Person External Interview' },
    { serviceId: 3, serviceName: 'Online Technical Assessment' }
  ];
  countryTypes: ICountry[] |any =[]
  ExternalInterviewer: boolean = false;
  constructor(
    private fb: FormBuilder,
    private store: Store<IAppState>,
<<<<<<< HEAD
=======
    private loadingService: LoadingSpinnerService,
>>>>>>> 7c4f0a6e14310cfff0a7264fb83ea72e761db4a5
  ) {

  }
  ngOnInit(): void {
<<<<<<< HEAD
=======
    this.loadingService.showLoading()
>>>>>>> 7c4f0a6e14310cfff0a7264fb83ea72e761db4a5
    this.manageService = this.fb.group({
      service: ['', Validators.required],
      serviceStartDate: ['', Validators.required],
      serviceEndDate: ['', Validators.required],
      country: ['', Validators.required],
      description: ['', Validators.required],
    });
     this.store.select(selectCountries).subscribe(countries => {
          this.countryTypes = countries
        })

  }
  manageServiceFormGroup = new FormGroup({
    service: new FormControl('', Validators.required),
    serviceStartDate: new FormControl('', Validators.required),
    serviceEndDate: new FormControl('', Validators.required),
    description: new FormControl('', Validators.required),
    country: new FormControl([], Validators.required),

  })
  onBack() {
    window.history.back();
  }

}
