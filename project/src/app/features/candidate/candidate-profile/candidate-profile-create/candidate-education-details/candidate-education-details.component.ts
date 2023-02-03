import { Component } from '@angular/core';

@Component({
  selector: 'hb-candidate-education-details',
  templateUrl: './candidate-education-details.component.html',
  styleUrls: ['./candidate-education-details.component.scss']
})
export class CandidateEducationDetailsComponent {
  startdate: Date | undefined;
  enddate: Date | undefined;
  values2: string[] | undefined;
}
