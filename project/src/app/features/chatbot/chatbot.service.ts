import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { ChatbotResponse, NavigationTarget } from './chatbot.types';
import { JobPostService } from '../company/job-post/job-post.service';
import { IJobPost } from '../company/job-post/models/job-post.model';

import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class ChatbotService {
    private targets: NavigationTarget[] = [];
    private isOpenSubject = new BehaviorSubject<boolean>(false);
    isOpen$ = this.isOpenSubject.asObservable();
    private openaiApiKey = (environment as any).openaiApiKey || '';
    private pendingJobPost: IJobPost | null = null;

    constructor(
        private router: Router,
        private http: HttpClient,
        private jobPostService: JobPostService
    ) {
        this.initTargets();
        if (typeof sessionStorage !== 'undefined') {
            const isOpen = sessionStorage.getItem('chatbot_isOpen') === 'true';
            this.isOpenSubject.next(isOpen);
        }
    }

    // setApiKey and getApiKey are no longer needed for external configuration, 
    // but getApiKey might be used internally or we can just use the property.
    // I will remove setApiKey and keep getApiKey returning the env value.

    getApiKey(): string {
        return this.openaiApiKey;
    }

    toggle() {
        const newState = !this.isOpenSubject.value;
        this.isOpenSubject.next(newState);
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem('chatbot_isOpen', String(newState));
        }
    }

    private initTargets() {
        this.targets = [
            { id: 'dashboard', label: 'Dashboard', route: '/company/dashboard', keywords: ['home', 'main', 'stats'] },
            { id: 'job-seekers', label: 'Job Seekers', route: '/company/job-seeker', keywords: ['candidates', 'applicants', 'people'] },
            { id: 'interviews', label: 'Interviews', route: '/company/interviews', keywords: ['meetings', 'schedule'] },
            { id: 'interviewers', label: 'Interviewers', route: '/company/interviewers', keywords: ['team', 'panel'] },
            { id: 'payments', label: 'Payments', route: '/company/payments', keywords: ['billing', 'subscription', 'invoices', 'money'] },
            { id: 'role-management', label: 'Role Management', route: '/company/role-management', keywords: ['roles', 'permissions', 'users'] },
            { id: 'company-profile', label: 'Company Profile', route: '/company/profile', keywords: ['settings', 'account', 'profile'] },
            { id: 'sa-dashboard', label: 'SuperAdmin Dashboard', route: '/superAdmin/dashboard', keywords: ['admin home'] },
            { id: 'sa-companies', label: 'Companies', route: '/superAdmin/company', keywords: ['clients', 'organizations'] },
            { id: 'company-management', label: 'Company Management', route: '/company/company-management', keywords: ['manage', 'roles', 'permissions', 'users', 'clients', 'organizations'] },
        ];
    }

    sendMessage(text: string): Observable<ChatbotResponse> {
        const query = text.toLowerCase();

        // 1. Check for pending job confirmation
        if (this.pendingJobPost && (query === 'yes' || query === 'confirm')) {
            return this.confirmJobCreation();
        } else if (this.pendingJobPost && (query === 'no' || query === 'cancel')) {
            this.pendingJobPost = null;
            return of({
                intent: 'answer',
                navigation: { targetId: null, confidence: 1 },
                message: { type: 'plain', text: 'Job creation cancelled.', suggestions: [] }
            });
        }

        // 2. Check for Job Creation Intent
        if (query.includes('create') && query.includes('job') || query.includes('post') && query.includes('job')) {
            if (!this.openaiApiKey) {
                return of({
                    intent: 'answer',
                    navigation: { targetId: null, confidence: 1 },
                    message: { type: 'plain', text: 'Please set your AI API Key in settings first.', suggestions: [] }
                });
            }
            return this.createJobPostWithAI(text);
        }

        // 3. Check for navigation intent
        const navMatch = this.findNavigationTarget(query);
        if (navMatch) {
            return of({
                intent: 'navigate',
                navigation: { targetId: navMatch.id, confidence: 0.9 },
                message: { type: 'plain', text: `Navigating to ${navMatch.label}...`, suggestions: [] }
            });
        }

        // 4. Help/Answer
        if (query.includes('help')) {
            return of({
                intent: 'answer',
                navigation: { targetId: null, confidence: 1 },
                message: {
                    type: 'plain',
                    text: 'I can help you navigate or create job posts. Try "Create a job post for Java Developer" or "Go to Dashboard".',
                    suggestions: ['Create a job post', 'Go to Dashboard']
                }
            });
        }

        return of({
            intent: 'unknown',
            navigation: { targetId: null, confidence: 0 },
            message: {
                type: 'plain',
                text: "I'm not sure. Try asking to create a job post or navigate to a page.",
                suggestions: ['Create a job post', 'Go to Dashboard']
            }
        });
    }

    private createJobPostWithAI(text: string): Observable<ChatbotResponse> {
        const url = 'https://api.openai.com/v1/chat/completions';
        const headers = new HttpHeaders({
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.openaiApiKey}`
        });

        const systemPrompt = `You are an AI assistant that extracts job post details from user input and formats them into a specific JSON structure.
    The JSON structure must match the 'IJobPost' interface.
    Here is a sample valid JSON payload:
    {
      "companyID": 79, "jobPostID": 0, "description": "<p>Job Description...</p>", "title": "Java Developer",
      "minPay": 60000, "maxPay": 80000, "modeOfWork": 1, "rounds": 1, "currency": "USD",
      "expiryDate": "2026-01-04T09:04:17.712Z", "isActive": true, "isDeleted": false, "status": "ACTIVE",
      "jobPostSkills": [{"skillID": 2, "yearsOfExperience": 4, "isRequired": true}],
      "jobPostLocations": [{"countryID": 101, "stateID": 4012, "cityID": 132132}]
    }
    Extract the title, description, skills (map to IDs if possible, else use best guess or 0), pay, etc.
    Return ONLY the JSON.`;

        const body = {
            model: "gpt-4o-mini-2024-07-18",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: text }
            ]
        };

        return this.http.post<any>(url, body, { headers }).pipe(
            map(response => {
                const content = response.choices[0].message.content;
                try {
                    const jobData = JSON.parse(content);
                    this.pendingJobPost = jobData;
                    return {
                        intent: 'answer',
                        navigation: { targetId: null, confidence: 1 },
                        message: {
                            type: 'plain',
                            text: `I've prepared a job post for "${jobData.title}". Do you want to create it?`,
                            suggestions: ['Yes', 'No']
                        }
                    } as ChatbotResponse;
                } catch (e) {
                    return {
                        intent: 'answer',
                        navigation: { targetId: null, confidence: 0 },
                        message: { type: 'plain', text: 'Failed to parse AI response. Please try again.', suggestions: [] }
                    } as ChatbotResponse;
                }
            }),
            catchError(err => {
                console.error('AI API Error:', err);
                let errorMessage = 'Error calling AI. Check console for details.';

                if (err.status === 429) {
                    errorMessage = 'AI Rate Limit Exceeded. Please check your API quota/billing.';
                } else if (err.status === 401) {
                    errorMessage = 'Invalid AI API Key. Please check your configuration.';
                }

                return of({
                    intent: 'answer',
                    navigation: { targetId: null, confidence: 0 },
                    message: { type: 'plain', text: errorMessage, suggestions: [] }
                } as ChatbotResponse);
            })
        );
    }

    private confirmJobCreation(): Observable<ChatbotResponse> {
        if (!this.pendingJobPost) return of({} as any);

        // Ensure required fields for the API
        const finalPayload = {
            ...this.pendingJobPost,
            companyID: this.jobPostService.getCompanyId() || 0, // Get actual company ID
            userID: 0, // Should be current user ID
            createdDate: new Date(),
            modifiedDate: new Date()
        };

        return this.jobPostService.createJobPost(finalPayload).pipe(
            map(res => {
                this.pendingJobPost = null;
                return {
                    intent: 'answer',
                    navigation: { targetId: null, confidence: 1 },
                    message: { type: 'plain', text: 'Job post created successfully!', suggestions: ['Go to Dashboard'] }
                } as ChatbotResponse;
            }),
            catchError(err => {
                return of({
                    intent: 'answer',
                    navigation: { targetId: null, confidence: 0 },
                    message: { type: 'plain', text: 'Failed to create job post on server.', suggestions: [] }
                } as ChatbotResponse);
            })
        );
    }

    private findNavigationTarget(query: string): NavigationTarget | null {
        const cleanQuery = query.replace(/go to|open|navigate to|show|view/g, '').trim();
        return this.targets.find(t =>
            t.label.toLowerCase().includes(cleanQuery) ||
            t.keywords.some(k => cleanQuery.includes(k)) ||
            (cleanQuery.length > 3 && t.route.includes(cleanQuery))
        ) || null;
    }

    getNavigationTargets(): NavigationTarget[] {
        return this.targets;
    }

    scanRoutes() { }
}
