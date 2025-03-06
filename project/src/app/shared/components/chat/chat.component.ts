import { Component } from '@angular/core';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'hb-chat',
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss'
})
export class ChatComponent {
  
  constructor(
    private userService: UserService
  ){

  }

}
