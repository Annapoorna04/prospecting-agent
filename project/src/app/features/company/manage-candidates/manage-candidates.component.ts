import { Component } from '@angular/core';

@Component({
  selector: 'hb-manage-candidates',
  templateUrl: './manage-candidates.component.html',
  styleUrls: ['./manage-candidates.component.scss']
})
export class ManageCandidatesComponent {
 candidates: any[] = [
    { CandidateName: 'Syamini Venugopal', EmailId: 'syamini.venugop...', mbno: '+91 8976543210', InterviewRound: '1', CurrentStatus: '', Skillset: 'HTML,CS...' },
    { CandidateName: 'test User', EmailId: 'test@gma...', mbno: '+91 8976543210', InterviewRound: '2', CurrentStatus: '', Skillset: '' }
  ];
  inviteModalDisplay: boolean = false;
  showinviteModal() {
    this.inviteModalDisplay = true;
  }

}
