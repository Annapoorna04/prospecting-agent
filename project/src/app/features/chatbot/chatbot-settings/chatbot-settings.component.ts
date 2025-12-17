import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ChatbotService } from '../chatbot.service';
import { NavigationTarget } from '../chatbot.types';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
    selector: 'app-chatbot-settings',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './chatbot-settings.component.html',
    styleUrls: ['./chatbot-settings.component.scss']
})
export class ChatbotSettingsComponent implements OnInit {
    targets: NavigationTarget[] = [];

    constructor(private chatbotService: ChatbotService, private router: Router) { }

    ngOnInit() {
        this.targets = this.chatbotService.getNavigationTargets();
    }

    close() {
        this.router.navigateByUrl('/');
    }
}
