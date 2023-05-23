import { Component, Input } from '@angular/core';
import { CandidateService } from '../../../services/candidate.service';
import { ICandidateEmploymentsFormGroup } from '../../../models/candidate.model';
import { FormGroup } from '@angular/forms';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { Store, select } from '@ngrx/store';
import { setCurrentCandidateEmploymentsAction } from 'src/app/core/store/candidate/candidate.actions';
import { selectCandidateEmployments } from 'src/app/core/store/candidate/candidate.selectors';

@Component({
  selector: 'hb-candidate-employment-details',
  templateUrl: './candidate-employment-details.component.html',
  styleUrls: ['./candidate-employment-details.component.scss']
})
export class CandidateEmploymentDetailsComponent {
  @Input() masterData!: IMasterData;
  @Input() userProfileID!: number;

  startdate: Date | undefined;
  enddate: Date | undefined;

  employments: any[] = [];
  employmentsList: any[] = [];

  employmentForm!: FormGroup<ICandidateEmploymentsFormGroup>;

  noticePeriodList = [
    { name: 'Immediate Joining', value: 0 },
    { name: '15 Days', value: 15 },
    { name: '1 Month', value: 30 },
    { name: '2 Months', value: 60 },
    { name: '3 Months', value: 90 }
  ];

  constructor(private candidateService: CandidateService, private store: Store) {}

  ngOnInit() {
    this.store.pipe(select(selectCandidateEmployments)).subscribe(employments => this.employmentsList = employments);
    this.employmentForm = this.candidateService.createEmploymentFormGrup();
  }

  workingCurrently(event: any) {
    console.log('Working currently:', event);
    console.log('Control:', this.employmentForm.get('isWorkingCurrently')?.value);
  }

  submit() {
    this.employmentForm.patchValue({
      userProfileID: this.userProfileID
    });
    this.employments.push(this.employmentForm.value);
    // console.log('UserProfileID:', this.userProfileID);
    console.log('Employment Form Submit:', this.employments);
    this.candidateService.createUserEmployments(this.employments).subscribe(response => {
      console.log('Employments Resposne:', response);
      // this.employments.push(response[0]);
      this.store.dispatch(setCurrentCandidateEmploymentsAction({employments: response}));
    });
  }
}
