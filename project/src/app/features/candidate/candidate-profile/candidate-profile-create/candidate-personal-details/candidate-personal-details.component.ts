import { Component } from '@angular/core';

@Component({
  selector: 'hb-candidate-personal-details',
  templateUrl: './candidate-personal-details.component.html',
  styleUrls: ['./candidate-personal-details.component.scss']
})
export class CandidatePersonalDetailsComponent {
  values2: string[] | undefined;
  date1: Date | undefined;
}
