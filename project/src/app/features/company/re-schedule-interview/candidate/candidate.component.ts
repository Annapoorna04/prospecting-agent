import { Component } from '@angular/core';

@Component({
  selector: 'hb-candidate',
  templateUrl: './candidate.component.html',
  styleUrls: ['./candidate.component.scss']
})
export class CandidateComponent {
  interviewer: string | undefined;
}
