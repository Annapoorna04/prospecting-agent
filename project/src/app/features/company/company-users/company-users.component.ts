import { Component } from '@angular/core';

@Component({
  selector: 'hb-company-users',
  templateUrl: './company-users.component.html',
  styleUrls: ['./company-users.component.scss']
})
export class CompanyUsersComponent {
  users: any[] = [
    { user: 'syamini@scadea.com', department: 'Web Development', designation: 'UI Designer', role: 'Super Admin', status: 'Active', access: 'Full Access' },
    { user: 'test@scadea.com', department: 'Web Development', designation: 'UI Developer', role: 'Staff', status: 'Pending for Approval', access: '' }
  ];
  clonedUsers: { [s: string]: any; } = {};
  
  onRowEditInit(user:any) {
    console.log('Clicked');
    this.clonedUsers[user.id] = {...user};
}

onRowEditSave(user:any) {
    if (user.price > 0) {
        delete this.clonedUsers[user.id];
        // this.messageService.add({severity:'success', summary: 'Success', detail:'user is updated'});
    }  
    else {
        // this.messageService.add({severity:'error', summary: 'Error', detail:'Invalid Price'});
    }
}

onRowEditCancel(user: any, index: number) {
    this.users[index] = this.clonedUsers[user.id];
    delete this.users[user.id];
}
}
