import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'hb-add-plan-config',
  templateUrl: './add-plan-config.component.html',
  styleUrl: './add-plan-config.component.scss'
})
export class AddPlanConfigComponent {
  planForm!:FormGroup
  
  ExternalInterviewer: boolean = false;
  serviceOptions: { serviceId: number; serviceName: string }[] = [
    { serviceId: 1, serviceName: 'Ebot - Video-Keystroke Monitoring' },
    { serviceId: 2, serviceName: 'In-Person External Interview' },
    { serviceId: 3, serviceName: 'Online Technical Assessment' }
  ];
  constructor(
    private fb: FormBuilder
  ){}
  ngOnInit(): void {
    this.planForm = this.fb.group({
      planName: ['', Validators.required],
      discount: ['', Validators.required],
      planStartDate: ['', Validators.required],
      planEndDate: ['', Validators.required],
      description: ['', Validators.required],
      services: [[], Validators.required],
      inactive: [false]
    });
  }
  planFormGroup = new FormGroup({
    planName: new FormControl('', Validators.required),
    discount: new FormControl('', Validators.required),
    startDate: new FormControl('', Validators.required),
    endDate: new FormControl('', Validators.required),
    description: new FormControl('', Validators.required),
    services: new FormControl([], Validators.required),
  });
  
  // initializeForm() {
  //   this.configFormGroup = new FormGroup({
  //     planName: new FormControl('', Validators.required),
  //     discount: new FormControl(0, [Validators.required, Validators.min(0), Validators.max(100)]),
  //     planStartDate: new FormControl('', Validators.required),
  //     planEndDate: new FormControl('', Validators.required),
  //     description: new FormControl('', Validators.required),
  //     services: new FormControl([], Validators.required),
  //     isActive: new FormControl(true)
  //   });
  // }
  // private setDummyData(): void {
  //   const dummyData = {
  //     planName: ['Sample Plan'],
  //     discount: [10],
  //     planStartDate: [new Date('2024-01-01')],
  //     planEndDate: [new Date('2024-12-31')],
  //     description: ['This is a sample plan description.'],
  //     services: [1, 2], // IDs of selected services
  //     isActive: ['true']
  //   };

  //   this.configFormGroup.patchValue(dummyData);
  // }
  onBack(){ 
   window.history.back();
  }

}
