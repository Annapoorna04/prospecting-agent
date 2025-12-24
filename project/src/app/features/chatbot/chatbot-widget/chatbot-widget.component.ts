import { Component, OnInit, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { ChatbotService } from '../chatbot.service';
import { ChatMessage, ChatbotResponse } from '../chatbot.types';
import { Router } from '@angular/router';

@Component({
    selector: 'hb-chatbot-widget',
    templateUrl: './chatbot-widget.component.html',
    styleUrls: ['./chatbot-widget.component.scss']
})
export class ChatbotWidgetComponent implements OnInit, AfterViewChecked {
    isOpen = false;
    messages: ChatMessage[] = [];
    userInput = '';
    isLoading = false;
    isLoggedIn = false;

    @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

    constructor(private chatbotService: ChatbotService, private router: Router) { }

    ngOnInit() {
        if (typeof localStorage !== 'undefined') {
            const token = localStorage.getItem('auth-token');
            this.isLoggedIn = !!token;
        }

        this.chatbotService.isOpen$.subscribe(isOpen => {
            this.isOpen = isOpen;
        });

        // Initial greeting
        if (this.messages.length === 0) {
            this.addBotMessage('Hello! I can help you navigate the application. How can I help you today?');
        }
    }

    ngAfterViewChecked() {
        this.scrollToBottom();
    }

    toggle() {
        this.chatbotService.toggle();
    }

    openSettings() {
        this.router.navigateByUrl('/chatbot/settings');
        this.toggle();
    }

    sendMessage() {
        if (!this.userInput.trim()) return;

        const text = this.userInput;
        this.userInput = '';
        this.addUserMessage(text);
        this.isLoading = true;

        this.chatbotService.sendMessage(text).subscribe(response => {
            this.isLoading = false;
            this.handleResponse(response);
        });
    }

    handleSuggestion(suggestion: string) {
        this.userInput = suggestion;
        this.sendMessage();
    }

    private handleResponse(response: ChatbotResponse) {
        this.addBotMessage(response.message.text, response.message.suggestions);

        if (response.intent === 'navigate' && response.navigation.targetId) {
            const target = this.chatbotService.getNavigationTargets().find(t => t.id === response.navigation.targetId);
            if (target) {
                setTimeout(() => {
                    this.router.navigateByUrl(target.route);
                }, 1000);
            }
        }
    }

    private addUserMessage(text: string) {
        this.messages.push({
            sender: 'user',
            text,
            timestamp: new Date()
        });
    }

    private addBotMessage(text: string, suggestions?: string[]) {
        this.messages.push({
            sender: 'bot',
            text,
            suggestions,
            timestamp: new Date()
        });
    }

    private scrollToBottom(): void {
        try {
            if (this.scrollContainer) {
                this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
            }
        } catch (err) { }
    }
}
