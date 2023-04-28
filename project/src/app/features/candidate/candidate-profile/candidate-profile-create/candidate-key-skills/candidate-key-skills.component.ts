import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { ICandidateBasicDetailsFormGroup, ICandidateSkillsFormGroup } from '../../../models/candidate.model';
import { CandidateService } from '../../../services/candidate.service';
import { IMasterData, ISkill } from 'src/app/shared/models/master-data.model';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-candidate-key-skills',
  templateUrl: './candidate-key-skills.component.html',
  styleUrls: ['./candidate-key-skills.component.scss']
})
export class CandidateKeySkillsComponent {
  @Input() userProfileID!: number;
  @Input() masterData!: IMasterData;
  // skillsData = [
  //   { skillID: 1, skillName: 'Angular 8' },
  // ]
  userSkills: any[] = [];

  skillsFormGroup!: FormGroup<ICandidateSkillsFormGroup>;

  constructor(private candidateService: CandidateService, private toastService: MessageService) {}

  ngOnInit() {

    this.skillsFormGroup = this.candidateService.createSkillsFormGroup(this.userProfileID);
  }

  removeSkill(skill: ISkill): void {
    this.userSkills = this.userSkills.filter(f => f.skillID !== skill.skillID);
  }

  addSkill() {
    if ( this.skillsFormGroup.controls.skillID.value > 0 ) {
      const currentSkill = this.masterData.skills.filter(f => f.skillID === this.skillsFormGroup.controls.skillID.value)
      this.userSkills.push({
        skillID: this.skillsFormGroup.controls.skillID.value,
        skillName: currentSkill[0].skillName,
        yearsOfExperience: this.skillsFormGroup.controls.yearsOfExperience.value,
        userProfileID: this.userProfileID
      });
      this.skillsFormGroup.reset();
    }
  }

  onSave() {
    console.log('User Skills:', this.userSkills);
    this.candidateService.createUserSkills(this.userSkills).subscribe({
      next: response => {
        console.log('Candidate Skills Response:', response);
      },
      error: error => {
        this.toastService.add({
          severity: 'error',
          summary: error.statusText,
          detail: error.error.Message
        });
      }
    });
  }
}
