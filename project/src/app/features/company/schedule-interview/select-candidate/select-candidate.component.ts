import { Component } from '@angular/core';

@Component({
  selector: 'hb-select-candidate',
  templateUrl: './select-candidate.component.html',
  styleUrls: ['./select-candidate.component.scss']
})
export class SelectCandidateComponent {
  interviews: any[] = [
    { candidatename: 'Ashish Sam', email: 'ashish.sam@scadea.com', mobilenumber: '99999 99999',  jobtitle: 'Frontend Developer', exp: '7 Years', skillset: 'Angular, React', reguser: '001', status: 'Active' },
    
    

  ];
  visible!: boolean;
  showDialog() {
  this.visible = true;
  }

  

}


