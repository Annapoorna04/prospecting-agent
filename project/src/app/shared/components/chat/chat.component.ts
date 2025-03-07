import { Component } from '@angular/core';
import { UserService } from '../../services/user.service';
interface Chat {
  id: number;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unread:number| null;
  messages: { text: string; time: string; isSent: boolean }[];
}

@Component({
  selector: 'hb-chat',
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss'
})
export class ChatComponent {
  searchQuery: string = '';
  newMessage: string = '';
  chats: Chat[] = [
    {
      id: 1,
      name: 'Jessica Drew',
      avatar: '../../../../assets/icons/Avatar.svg',
      lastMessage: 'Ok, see you later',
      time: '18:30',
      unread: 5,
      messages: [
        { text: 'Hello!', time: '18:12', isSent: false },
        { text: 'How are you?', time: '18:14', isSent: true }
      ]
    },
    {
      id: 2,
      name: 'Greg James',
      avatar: '../../../../assets/icons/Avatar.svg',
      lastMessage: 'I got a job at SpaceX 🎉🚀',
      time: '18:02',
      unread: null,
      messages: [
        { text: 'Hey!', time: '18:00', isSent: false },
        { text: 'I got a job at SpaceX 🎉🚀', time: '18:02', isSent: true }
      ]
    },
    {
      id: 3,
      name: 'Utkrista Tuladhar',
      avatar: '../../../../assets/icons/Avatar.svg',
      lastMessage: 'where is my girl? 🎉🚀',
      time: '18:02',
      unread: null,
      messages: [
        { text: 'Hey!', time: '18:00', isSent: false },
        { text: 'i have a crush on you 🎉🚀', time: '18:02', isSent: true }
      ]
    },
    {
      id: 4,
      name: 'Omit',
      avatar: '../../../../assets/icons/Avatar.svg',
      lastMessage: 'i love my wife? <3',
      time: '18:02',
      unread: null,
      messages: [
        { text: 'Hey!', time: '18:00', isSent: false },
        { text: 'she my everything 🎉🚀', time: '18:02', isSent: true }
      ]
    },
    

  ];


  constructor(
    private userService: UserService
  ) {

  }
  selectedChat: Chat | null = this.chats[0];

  filteredChats(): Chat[] {
    return this.chats.filter(chat => chat.name.toLowerCase().includes(this.searchQuery.toLowerCase()));
  }
  selectChat(chat: Chat): void {
    this.selectedChat = chat;
  }
  sendMessage(): void {
    if (this.newMessage.trim() && this.selectedChat) {
      this.selectedChat.messages.push({
        text: this.newMessage,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSent: true
      });
      this.newMessage = '';
    }
  }

}
