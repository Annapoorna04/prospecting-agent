import { Component } from '@angular/core';

@Component({
  selector: 'hb-invite-colleagues',
  templateUrl: './invite-colleagues.component.html',
  styleUrls: ['./invite-colleagues.component.scss']
})
export class InviteColleaguesComponent {
  user: any[] = [
    { name: 'Syamini Venugopal', email: 'syamini.venugopal@scadea.com', role: 'Ui Designer',  skills: 'HTML,CSS,Ja..', note: 'dffgkjsgklfk...' },
    { name: 'Kalpak r', email: 'kalpak.palekar@scadea.com', role: 'Sr. UI/Angular Developer',  skills: 'HTML,CSS,Ja..', note: 'erwrter...' }
  ];
}
