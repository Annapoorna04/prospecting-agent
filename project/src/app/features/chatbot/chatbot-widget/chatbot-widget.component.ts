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
    userRole: 'company' | 'candidate' | 'freelancer' = 'company';

    ngOnInit() {
        if (typeof localStorage !== 'undefined') {
            const token = localStorage.getItem('auth-token');
            this.isLoggedIn = !!token;

            //check persona
            const storedRole = localStorage.getItem('user-role');
            if (storedRole === 'freelancer') {
                this.userRole = 'freelancer';
            } else if (storedRole === 'candidate' || storedRole === 'jobseeker') {
                this.userRole = 'candidate';
            } else {
                this.userRole = 'company';
            }

            this.chatbotService.setUserRole(this.userRole);
        }

        this.chatbotService.isOpen$.subscribe(isOpen => {
            this.isOpen = isOpen;
        });

        // Initial greeting 
        if (this.messages.length === 0) {
            this.addBotMessage(
                'Hi — I’m HiperAI. What would you like to do?',
                this.getRoleBasedSuggestions()
            );
        }
    }

    ngAfterViewChecked() {
        this.scrollToBottom();
    }
    private getRoleBasedSuggestions(): string[] {
        switch (this.userRole) {
            case 'candidate':
                return [
                    'Search jobs',
                    'Go to Dashboard',
                    'Interviews',
                    'Ask a question'
                ];

            case 'freelancer':
                return [
                    'My interviews',
                    'Availability',
                    'Earnings',
                    'Ask a question'
                ];

            default:
                return [
                    'Post a job',
                    'View candidates',
                    'Schedule interviews',
                    'Payments',
                    'Give Feedback',
                    'Ask a question'
                ];
        }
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
        const normalized = suggestion.toLowerCase();

        // Role-based navigation with confirmation message
        if (this.userRole === 'freelancer') {
            if (normalized === 'my interviews' || normalized === 'interviews') {
                this.addBotMessage('Navigating to My Interviews...');
                setTimeout(() => {
                    this.router.navigateByUrl('/interviewer/interviews');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized === 'availability' || normalized === 'set availability') {
                this.addBotMessage('Navigating to Set Availability...');
                setTimeout(() => {
                    this.router.navigateByUrl('/interviewer/set-availability');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized === 'earnings' || normalized === 'my earnings') {
                this.addBotMessage('Navigating to Earnings...');
                setTimeout(() => {
                    this.router.navigateByUrl('/interviewer/finance');
                    this.toggle();
                }, 800);
                return;
            }
        } else if (this.userRole === 'candidate') {
            if (normalized === 'search jobs') {
                this.addBotMessage('Navigating to Job Matches...');
                setTimeout(() => {
                    this.router.navigateByUrl('/jobseeker/ai-job-matches');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized === 'go to dashboard' || normalized === 'dashboard') {
                this.addBotMessage('Navigating to Dashboard...');
                setTimeout(() => {
                    this.router.navigateByUrl('/jobseeker/candidate-dashboard');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized === 'interviews' || normalized === 'my interviews') {
                this.addBotMessage('Navigating to My Interviews...');
                setTimeout(() => {
                    this.router.navigateByUrl('/jobseeker/interviews');
                    this.toggle();
                }, 800);
                return;
            }
        } else {
            // Company defaults
            switch (normalized) {
                case 'give feedback':
                    this.addBotMessage('Navigating to Candidate Feedback...');
                    setTimeout(() => {
                        this.router.navigateByUrl('/company/view-interview/candidate-feedback');
                        this.toggle();
                    }, 800);
                    return;
                case 'schedule interviews':
                case 'schedule interview':
                    this.addBotMessage('Navigating to Interviews...');
                    setTimeout(() => {
                        this.router.navigateByUrl('/company/interviews');
                        this.toggle();
                    }, 800);
                    return;
                case 'payments':
                    this.addBotMessage('Navigating to Payments...');
                    setTimeout(() => {
                        this.router.navigateByUrl('/company/payments');
                        this.toggle();
                    }, 800);
                    return;
            }
        }

        // normal user message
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
