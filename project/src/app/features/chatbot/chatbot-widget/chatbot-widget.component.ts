import { Component, OnInit, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { ChatbotService } from '../chatbot.service';
import { ChatMessage, ChatbotResponse } from '../chatbot.types';
import { NavigationEnd, Router } from '@angular/router';
import { NavigationEnd, Router } from '@angular/router';

@Component({
    selector: 'hb-chatbot-widget',
    templateUrl: './chatbot-widget.component.html',
    styleUrls: ['./chatbot-widget.component.scss']
})
export class ChatbotWidgetComponent implements OnInit, AfterViewChecked {
    isOpen = false;
    messages: ChatMessage[] = [];
    isLoading = false;
    isLoggedIn = false;
    private lastAuthToken: string | null = null;
    private lastAuthToken: string | null = null;

    @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

    constructor(private chatbotService: ChatbotService, private router: Router) { }
    userRole: 'company' | 'candidate' | 'freelancer' = 'company';
    userRole: 'company' | 'candidate' | 'freelancer' = 'company';

    ngOnInit() {
        // Initial persona sync (handles no-refresh persona switching).
        this.syncPersonaAndResetIfNeeded(this.router.url, true);
        // Initial persona sync (handles no-refresh persona switching).
        this.syncPersonaAndResetIfNeeded(this.router.url, true);

        this.chatbotService.isOpen$.subscribe(isOpen => {
            this.isOpen = isOpen;
        });

        // Keep persona and conversation aligned as the user navigates between personas.
        this.router.events.subscribe((event) => {
            if (event instanceof NavigationEnd) {
                this.syncPersonaAndResetIfNeeded(event.urlAfterRedirects || event.url, false);
            }
        });
        // Keep persona and conversation aligned as the user navigates between personas.
        this.router.events.subscribe((event) => {
            if (event instanceof NavigationEnd) {
                this.syncPersonaAndResetIfNeeded(event.urlAfterRedirects || event.url, false);
            }
        });
    }

    ngAfterViewChecked() {
        this.scrollToBottom();
    }

    private detectRoleFromUrl(url: string): 'company' | 'candidate' | 'freelancer' | null {
        const u = (url || '').toLowerCase();
        // If we are under any /company route, we always treat the persona as company,
        // even if the path includes /interviewer as a sub-section.
        if (u.includes('/company')) return 'company';
        if (u.includes('/jobseeker')) return 'candidate';
        if (u.includes('/interviewer')) return 'freelancer';
        return null;
    }

    private detectRoleFromStorage(): 'company' | 'candidate' | 'freelancer' {
        if (typeof localStorage === 'undefined') return 'company';
        const storedRole = localStorage.getItem('user-role');
        if (storedRole === 'freelancer') return 'freelancer';
        if (storedRole === 'candidate' || storedRole === 'jobseeker') return 'candidate';
        return 'company';
    }

    private resetConversation() {
        this.messages = [];
        this.isLoading = false;
        this.addBotMessage(
            "Hi — I’m HiperAI. How can I help you today?",
            this.getRoleBasedSuggestions()
        );
    }

    private syncPersonaAndResetIfNeeded(url: string, forceReset: boolean) {
        // 1) Track login state changes (logout/login without refresh).
        const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth-token') : null;
        const nextLoggedIn = !!token;
        const authChanged = this.lastAuthToken !== token || this.isLoggedIn !== nextLoggedIn;
        this.lastAuthToken = token;
        this.isLoggedIn = nextLoggedIn;

        // 2) Persona detection is URL-first (more reliable than cached storage when switching personas).
        const roleFromUrl = this.detectRoleFromUrl(url);
        const nextRole = roleFromUrl ?? this.detectRoleFromStorage();

        const roleChanged = this.userRole !== nextRole;
        if (roleChanged) {
            this.userRole = nextRole;
            this.chatbotService.setUserRole(this.userRole);
            // Keep storage aligned so other app parts (if any) read the correct persona.
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('user-role', this.userRole);
            }
        } else if (forceReset) {
            // Ensure chatbot service persona is synced on first load.
            this.chatbotService.setUserRole(this.userRole);
        }

        // 3) Clear conversation when switching personas or auth changes (prevents cross-persona cache bleed).
        if (forceReset || roleChanged || authChanged || this.messages.length === 0) {
            this.resetConversation();
        }
    }
    private getRoleBasedSuggestions(): string[] {
        switch (this.userRole) {
            case 'candidate':
                return [
                    'Would you like to search for jobs?',
                    'Would you like to go to your dashboard?',
                    'Would you like to see your interviews?',
                    'Would you like to ask a question?'
                ];

            case 'freelancer':
                return [
                    'Would you like to see your interviews?',
                    'Would you like to set your availability?',
                    'Would you like to view your earnings?',
                    'Would you like to ask a question?'
                ];

            default:
                return [
                    'Would you like to create a job post?',
                    'Would you like to view candidates?',
                    'Would you like to see interview history?',
                    'Would you like to view billing & subscription?',
                    'Would you like to ask a question?'
                ];
        }
    }


    toggle() {
        this.chatbotService.toggle();
    }

    private sendText(text: string) {
        const trimmed = text.trim();
        if (!trimmed) return;
    private sendText(text: string) {
        const trimmed = text.trim();
        if (!trimmed) return;

        this.addUserMessage(trimmed);
        this.addUserMessage(trimmed);
        this.isLoading = true;

        this.chatbotService.sendMessage(trimmed).subscribe(response => {
        this.chatbotService.sendMessage(trimmed).subscribe(response => {
            this.isLoading = false;
            this.handleResponse(response);
        });
    }

    handleSuggestion(suggestion: string) {
        const normalized = (suggestion || '').toLowerCase().trim();

        // Role-based navigation with confirmation message
        if (this.userRole === 'freelancer') {
            if (normalized.includes('interview')) {
                this.addBotMessage('Sure — opening your interviews.');
                setTimeout(() => {
                    this.router.navigateByUrl('/interviewer/interviews');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized.includes('availability')) {
                this.addBotMessage('Sure — opening availability.');
                setTimeout(() => {
                    this.router.navigateByUrl('/interviewer/set-availability');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized.includes('earning')) {
                this.addBotMessage('Sure — opening earnings.');
                setTimeout(() => {
                    this.router.navigateByUrl('/interviewer/finance');
                    this.toggle();
                }, 800);
                return;
            }
        } else if (this.userRole === 'candidate') {
            if (normalized.includes('search') && normalized.includes('job')) {
                this.addBotMessage('Sure — opening job matches.');
                setTimeout(() => {
                    this.router.navigateByUrl('/jobseeker/ai-job-matches');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized.includes('dashboard')) {
                this.addBotMessage('Sure — opening your dashboard.');
                setTimeout(() => {
                    this.router.navigateByUrl('/jobseeker/candidate-dashboard');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized.includes('interview')) {
                this.addBotMessage('Sure — opening your interviews.');
                setTimeout(() => {
                    this.router.navigateByUrl('/jobseeker/interviews');
                    this.toggle();
                }, 800);
                return;
            }
        } else {
            // Company defaults
            // Special case: "How do I track candidate progress?" should be treated as an FAQ, not navigation.
            if (normalized.includes('track') && normalized.includes('candidate') && normalized.includes('progress')) {
                this.sendText(suggestion);
                return;
            }

            if (normalized.includes('feedback')) {
                this.addBotMessage('Sure — opening candidate feedback.');
                setTimeout(() => {
                    this.router.navigateByUrl('/company/view-interview/candidate-feedback');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized.includes('interview') && (normalized.includes('history') || normalized.includes('schedule'))) {
                this.addBotMessage('Sure — opening interview history.');
                setTimeout(() => {
                    this.router.navigateByUrl('/company/interviews?tab=history');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized.includes('payment') || normalized.includes('billing')) {
                this.addBotMessage('Sure — opening billing & subscription.');
                setTimeout(() => {
                    this.router.navigateByUrl('/company/credit-point');
                    this.toggle();
                }, 800);
                return;
            }
            if (normalized.includes('candidate') || normalized.includes('applicant')) {
                this.addBotMessage('Sure — opening candidates.');
                setTimeout(() => {
                    this.router.navigateByUrl('/company/job-seeker');
                    this.toggle();
                }, 800);
                return;
            }
        }

        // Non-navigation actions (keep the UI friendly, but send a stable command internally)
        if (normalized.includes('ask') || normalized.includes('question') || normalized.includes('know')) {
            this.sendText('ask a question');
            return;
        }

        if (normalized.includes('create') && normalized.includes('job')) {
            // This matches the chatbot service's "post " / "create" command detection.
            this.sendText('post a job');
            return;
        }

        // Fallback: send the suggestion text as-is.
        this.sendText(suggestion);
    }

    private handleResponse(response: ChatbotResponse) {
        const suggestions =
            response?.message?.suggestions?.length ? response.message.suggestions : this.getRoleBasedSuggestions();
        this.addBotMessage(response.message.text, suggestions);
        const suggestions =
            response?.message?.suggestions?.length ? response.message.suggestions : this.getRoleBasedSuggestions();
        this.addBotMessage(response.message.text, suggestions);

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
