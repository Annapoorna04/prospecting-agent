import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ICompanyCandidate } from '../models/company.model';
import { IInviteCandidateFormGroup } from '../../../shared/models/candidate.model';
import { CompanyService } from '../services/company.service';
import { environment } from 'src/environments/environment';
@Component({
  selector: 'hb-manage-candidates',
  templateUrl: './manage-candidates.component.html',
  styleUrls: ['./manage-candidates.component.scss']
})
export class ManageCandidatesComponent {

  constructor(private companyService: CompanyService, private fb: FormBuilder) {}

  candidates: ICompanyCandidate[] = [];
  gridColumns: any = [];
  gridActions: any[] = [];
  inviteModalDisplay: boolean = false;
  inviteSuccessModal: boolean = false;

  inviteCandidateForm!: FormGroup<IInviteCandidateFormGroup>;

//  candidates: any[] = [
//     { CandidateName: 'Syamini Venugopal', EmailId: 'syamini.venugop...', mbno: '+91 8976543210', InterviewRound: '1', CurrentStatus: '', Skillset: 'HTML,CS...' },
//     { CandidateName: 'test User', EmailId: 'test@gma...', mbno: '+91 8976543210', InterviewRound: '2', CurrentStatus: '', Skillset: '' }
//   ];

  ngOnInit() {
    this.companyService.getCandidates().subscribe(response => {
      this.candidates = [];
    });

    this.gridColumns = [
      { title: 'First Name', field: 'firstName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Last Name', field: 'lastName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Mobile No', field: 'mobile', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Email', field: 'email', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'Status', field: 'status', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
    ];

    this.gridActions = [
      { text: 'View', action: 'VIEW', icon: 'pi pi-eye', classList: 'hb-action-icon hb-view-action' },
      { text: 'Edit', action: 'EDIT', icon: 'pi pi-file-edit', classList: 'hb-action-icon hb-edit-action' },
      { text: 'Delete', action: 'DELETE', icon: 'pi pi-trash', classList: 'hb-action-icon hb-danger-action' }
    ];

    this.inviteCandidateForm = this.companyService.inviteCandidateFormGroup();
  }

  showinviteModal() {
    this.inviteModalDisplay = true;
  }

  handleActionEvents(event: any) {
    console.log('Active Event:', event);
  }

  onInvite() {
    console.log('Invite Candidate Form:', this.inviteCandidateForm.value);
    const invitation = {
      companyId: 1,
      invitation: {
        ...this.inviteCandidateForm.value,

      }
    };
    this.companyService.inviteCandidate(invitation).subscribe(response => {
      console.log('Invite Response:', response);
      if ( response.statusCode === 200 ) {
        this.toggleInviteCandidateModal();
        this.inviteSuccessModal = true;
      }
    })
  }

  toggleInviteCandidateModal() {
    this.inviteCandidateForm.reset();
    this.inviteModalDisplay = false;
  }

  toggleInviteSuccessModal() {
    this.inviteSuccessModal = false;
  }
  images = {
    success: `${environment.imageSrc}/success.png`,
  }
}
