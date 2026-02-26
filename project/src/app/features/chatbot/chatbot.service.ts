import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { ChatbotResponse, NavigationTarget } from './chatbot.types';
import { JobPostService } from '../company/job-post/job-post.service';
import { IJobPost } from '../company/job-post/models/job-post.model';

import { environment } from '../../../environments/environment';

interface FAQItem {
    question: string;
    answer: string;
    category: string;
    userType: 'freelancer' | 'jobseeker' | 'company' | 'general';
}

@Injectable({
    providedIn: 'root'
})
export class ChatbotService {
    private targets: NavigationTarget[] = [];
    // Maps to userType and controls which FAQ or navigation are shown
    private currentUserType: 'freelancer' | 'jobseeker' | 'company' | 'general' = 'company';
    private faqs: FAQItem[] = [
        {
            question: 'How do I become a freelance interviewer?',
            answer: `Click 'Freelancer' from the homepage, complete your profile, and submit. We'll review and approve within 48 hours.`,
            category: 'Onboarding',
            userType: 'freelancer'
        },
        {
            question: 'Can I choose which interviews to take?',
            answer: `No. Either HiperBrains system will auto-assign you the interviews based on skill set, experience, availability and rate, or the job owner can manually schedule an interview for you.`,
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'How do I get paid as a freelancer?',
            answer: 'You get paid weekly for completed interviews via your selected payout method.',
            category: 'Payments',
            userType: 'freelancer'
        },
        {
            question: 'How much can I earn per interview?',
            answer: 'You can earn up to $250/hr, depending on complexity and duration. Your freelancer rate will be considered while scheduling interviews.',
            category: 'Payments',
            userType: 'freelancer'
        },
        {
            question: 'What happens if I miss an interview?',
            answer: 'A No Show status will be updated, and the company will be charged the freelancer amount.',
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'Can I edit my profile later?',
            answer: 'Yes. You can update your skills, rates, and availability anytime from the dashboard.',
            category: 'Profile',
            userType: 'freelancer'
        },
        {
            question: 'Do I need to provide interview questions?',
            answer: 'The platform offers CoPilot questions, which any interviewer can refer to.',
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'Are interview recordings accessible to me?',
            answer: 'No. If needed, a request can be made to the company.',
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'Can I work from any country?',
            answer: 'Yes, HiperBrains currently supports Canada, India, and the US.',
            category: 'Onboarding',
            userType: 'freelancer'
        },
        {
            question: 'How are interviews assigned?',
            answer: 'Interviews are assigned based on your skill match, availability, rating, and response speed.',
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'How do I apply for jobs?',
            answer: `Search for jobs on the homepage or dashboard, then click 'Apply' and upload your resume. Notifications and auto suggestions of matching jobs will be shown.`,
            category: 'Job Applications',
            userType: 'jobseeker'
        },
        {
            question: 'Can I upload multiple resumes?',
            answer: 'One version is maintained. While applying for a job, you can change it though.',
            category: 'Resume',
            userType: 'jobseeker'
        },
        {
            question: 'Will I receive test links automatically?',
            answer: 'Yes. If the job requires a skill test, a link is sent once you apply.',
            category: 'Assessments',
            userType: 'jobseeker'
        },
        {
            question: "How will I know if I've been shortlisted?",
            answer: "You'll receive an email and in-app notification when you move to the next stage.",
            category: 'Job Status',
            userType: 'jobseeker'
        },
        {
            question: 'Can I re-apply for a job?',
            answer: 'No.',
            category: 'Job Applications',
            userType: 'jobseeker'
        },
        {
            question: 'Is my data shared with third parties?',
            answer: 'No. Your data is only shared with companies where you apply.',
            category: 'Privacy',
            userType: 'jobseeker'
        },
        {
            question: 'Can I edit my profile info?',
            answer: "Yes. Go to your dashboard and click 'Edit Profile' to update details.",
            category: 'Profile',
            userType: 'jobseeker'
        },
        {
            question: 'Do I need to pay for using HiperBrains?',
            answer: 'No. It is completely free for job seekers.',
            category: 'General',
            userType: 'jobseeker'
        },
        {
            question: 'What types of roles are available?',
            answer: 'We support technical, design, product, and marketing roles across various experience levels.',
            category: 'Jobs',
            userType: 'jobseeker'
        },
        {
            question: 'Can I contact the company directly?',
            answer: 'Communication is handled within HiperBrains until an interview is scheduled.',
            category: 'Communication',
            userType: 'jobseeker'
        },
        {
            question: 'How do I post a new job?',
            answer: `Click 'Create Job' from your dashboard, fill in job details, and publish.`,
            category: 'Job Posting',
            userType: 'company'
        },
        {
            question: 'Can I assign internal team members for interviews?',
            answer: 'Yes. You can assign anyone from your team as an interviewer.',
            category: 'Interviewing',
            userType: 'company'
        },
        {
            question: 'How do I enable AI-based assessments?',
            answer: 'Ebot or Coding Tests are AI-based assessments that can be configured while posting a job.',
            category: 'Assessments',
            userType: 'company'
        },
        {
            question: 'Can I use freelance interviewers only?',
            answer: 'Yes. You can choose to rely completely on verified freelance interviewers.',
            category: 'Interviewing',
            userType: 'company'
        },
        {
            question: 'How do I track candidate progress?',
            answer: 'Use the candidate dashboard to view test results, interview feedback, and status.',
            category: 'Candidate Management',
            userType: 'company'
        },
        {
            question: 'What if I need to pause a job post?',
            answer: 'You can change the job post status to On Hold.',
            category: 'Job Posting',
            userType: 'company'
        },
        {
            question: 'How are interviewers rated?',
            answer: 'Each interviewer receives ratings from companies and job seekers to maintain quality.',
            category: 'Interviewing',
            userType: 'company'
        },
        {
            question: 'Is there a cost for using freelance interviewers?',
            answer: 'Yes. A per-hour rate is shown when assigning a freelancer.',
            category: 'Pricing',
            userType: 'company'
        },
        {
            question: 'Can I view interview recordings?',
            answer: 'Yes, if recording was enabled. Recordings are available in the interview history.',
            category: 'Interviewing',
            userType: 'company'
        },
        {
            question: 'How secure is candidate data?',
            answer: 'We use encryption and access control to ensure only your team sees your candidates.',
            category: 'Security',
            userType: 'company'
        },
        {
            question: 'What qualifications are required to join as a freelancer?',
            answer: 'We look for professionals with 3+ years of experience in tech, product, or related fields.',
            category: 'Onboarding',
            userType: 'freelancer'
        },
        {
            question: 'Can I update my hourly rate later?',
            answer: 'Yes, you can change your rate anytime from your freelancer dashboard.',
            category: 'Profile',
            userType: 'freelancer'
        },
        {
            question: 'Will my profile be visible to companies?',
            answer: "Yes, once approved, your profile is shared with companies when you're shortlisted.",
            category: 'Profile',
            userType: 'freelancer'
        },
        {
            question: 'How do I know when an interview is scheduled?',
            answer: 'You will receive both email and in-app notifications with the interview details.',
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'Can I decline an interview?',
            answer: "Yes, you can choose to decline if you're unavailable, but consistent rejections may affect your rating.",
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'Can I reschedule an interview?',
            answer: 'Yes, rescheduling is allowed if done at least 24 hours before the scheduled time.',
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'What payment methods are supported?',
            answer: 'We support bank transfers and Stripe, based on your country.',
            category: 'Payments',
            userType: 'freelancer'
        },
        {
            question: 'Do I get paid for cancelled interviews?',
            answer: 'No.',
            category: 'Payments',
            userType: 'freelancer'
        },
        {
            question: 'Can I search jobs by skill or location?',
            answer: 'Yes, filters are available to search by skill, experience, location, and company.',
            category: 'Job Applications',
            userType: 'jobseeker'
        },
        {
            question: 'Do I get alerts for new matching jobs?',
            answer: 'Yes, the system sends you notifications and email alerts based on your profile.',
            category: 'Job Applications',
            userType: 'jobseeker'
        },
        {
            question: 'Can I download my resume from the platform?',
            answer: 'Yes, you can download your latest uploaded version from the resume section.',
            category: 'Resume',
            userType: 'jobseeker'
        },
        {
            question: 'What happens if I miss a skill test?',
            answer: 'You may request a retest once; repeated misses might affect your candidacy.',
            category: 'Assessments',
            userType: 'jobseeker'
        },
        {
            question: 'Will I get interview feedback?',
            answer: 'Yes, if the interviewer provides feedback, it is visible on your dashboard.',
            category: 'Job Status',
            userType: 'jobseeker'
        },
        {
            question: 'How long is my data retained?',
            answer: 'Your data is retained for 1 year after your last login, unless deleted manually.',
            category: 'Privacy',
            userType: 'jobseeker'
        },
        {
            question: 'Can I duplicate an existing job post?',
            answer: "Yes, use the 'Clone' option in your dashboard to reuse job templates.",
            category: 'Job Posting',
            userType: 'company'
        },
        {
            question: 'Can I set expiry dates for job posts?',
            answer: 'Yes, you can set an expiry date or manually close the job at any time.',
            category: 'Job Posting',
            userType: 'company'
        },
        {
            question: 'How can I review interviewer credentials?',
            answer: 'You can view their profile, rating, and interview history before assigning.',
            category: 'Interviewing',
            userType: 'company'
        },
        {
            question: 'Can I add screening questions to interviews?',
            answer: 'Yes, you can configure the screening skills for Bot Interview, and our AI agent will generate the questions.',
            category: 'Interviewing',
            userType: 'company'
        },
        {
            question: 'Can I share candidate feedback with my team?',
            answer: 'Yes, if you set them as Point of Contact, they can view the feedback.',
            category: 'Candidate Management',
            userType: 'company'
        },
        {
            question: 'Are there bulk hiring packages?',
            answer: 'Yes, contact sales for volume-based pricing and custom hiring plans.',
            category: 'Pricing',
            userType: 'company'
        },
        {
            question: 'Is two-factor authentication supported?',
            answer: 'Yes, companies can enable 2FA for all team logins.',
            category: 'Security',
            userType: 'company'
        },
        {
            question: 'What happens after my freelancer profile is approved?',
            answer: 'You will start receiving interview assignments based on your skills, availability, and rate.',
            category: 'Onboarding',
            userType: 'freelancer'
        },
        {
            question: 'Is there a minimum availability required for freelancers?',
            answer: "While there's no strict minimum, being consistently available improves your chances of getting assignments.",
            category: 'Profile',
            userType: 'freelancer'
        },
        {
            question: "Can I view companies I've interviewed for?",
            answer: 'Yes, you can see your interview history including company names and feedback.',
            category: 'Interviewing',
            userType: 'freelancer'
        },
        {
            question: 'Can I mark a job as favorite?',
            answer: "Yes, use the 'Save' icon to bookmark jobs for later viewing.",
            category: 'Job Applications',
            userType: 'jobseeker'
        },
        {
            question: 'Are part-time or contract roles available?',
            answer: 'Yes, you can filter job listings by full-time, part-time, and contract roles.',
            category: 'Jobs',
            userType: 'jobseeker'
        },
        {
            question: 'Can I withdraw my job application?',
            answer: 'No, for now once applied it cannot be withdrawn.',
            category: 'Job Applications',
            userType: 'jobseeker'
        },
        {
            question: 'Can I clone settings from previous job posts?',
            answer: 'Yes, the platform allows cloning of job settings to speed up new postings.',
            category: 'Job Posting',
            userType: 'company'
        },
        {
            question: 'How do I invite internal team members to the platform?',
            answer: "Go to your company dashboard and click 'Invite Users' to send access links.",
            category: 'Team Management',
            userType: 'company'
        },
        {
            question: 'What analytics are available for job posts?',
            answer: 'You can view metrics like number of applicants, test completions, and interview conversion rates.',
            category: 'Analytics',
            userType: 'company'
        },
        {
            question: 'Is there customer support available?',
            answer: 'Yes, 24/7 live chat and email support are available from the help center.',
            category: 'Support',
            userType: 'general'
        },
        {
            question: 'Can I access the platform from mobile devices?',
            answer: 'Yes, the platform is fully responsive and accessible via mobile browsers.',
            category: 'General',
            userType: 'general'
        },
        {
            question: 'Is training provided for using the platform features?',
            answer: 'Yes, onboarding tutorials and help documents are available for all users.',
            category: 'General',
            userType: 'general'
        }
    ];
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


    getApiKey(): string {
        return this.openaiApiKey;
    }

    setUserRole(role: 'company' | 'candidate' | 'freelancer') {
        // Map UI roles to internal FAQ userType values
        switch (role) {
            case 'freelancer':
                this.currentUserType = 'freelancer';
                break;
            case 'candidate':
                this.currentUserType = 'jobseeker';
                break;
            default:
                this.currentUserType = 'company';
                break;
        }
        this.initTargets();
    }

    toggle() {
        const newState = !this.isOpenSubject.value;
        this.isOpenSubject.next(newState);
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem('chatbot_isOpen', String(newState));
        }
    }

    private initTargets() {
        // Persona specific navigation
        if (this.currentUserType === 'jobseeker') {
            this.targets = [
                { id: 'candidate-dashboard', label: 'Candidate Dashboard', route: '/jobseeker/candidate-dashboard', keywords: ['dashboard', 'home'] },
                { id: 'candidate-jobs', label: 'Jobs', route: '/jobs', keywords: ['jobs', 'search', 'apply'] },
            ];
        } else if (this.currentUserType === 'freelancer') {
            this.targets = [
                { id: 'freelancer-dashboard', label: 'Interviewer Dashboard', route: '/interviewer/dashboard', keywords: ['dashboard', 'home'] },
                { id: 'freelancer-interviews', label: 'My Interviews', route: '/interviewer/interviews', keywords: ['interviews', 'schedule', 'my interviews'] },
                { id: 'freelancer-earnings', label: 'Earnings', route: '/interviewer/finance', keywords: ['earnings', 'my earnings', 'finance', 'payments'] },
            ];
        } else {
            // Default user
            this.targets = [
                { id: 'dashboard', label: 'Dashboard', route: '/company/dashboard', keywords: ['home', 'main', 'stats'] },
                { id: 'job-seekers', label: 'Job Seekers', route: '/company/job-seeker', keywords: ['candidates', 'applicants', 'people'] },
                { id: 'jobs', label: 'Jobs', route: '/company/jobs', keywords: ['job','jobs','post','posting'] },
                { id: 'interviews', label: 'Interviews', route: '/company/interviews', keywords: ['meetings', 'schedule'] },
                { id: 'interviewers', label: 'Interviewers', route: '/company/interviewers', keywords: ['team', 'panel'] },
                { id: 'payments', label: 'Billing & Subscription', route: '/company/credit-point', keywords: ['payments', 'payment', 'billing', 'subscription', 'invoices', 'money', 'credits'] },
                { id: 'role-management', label: 'Role Management', route: '/company/role-management', keywords: ['roles', 'permissions', 'users'] },
                { id: 'company-profile', label: 'Company Profile', route: '/company/profile', keywords: ['settings', 'account', 'profile'] },
                { id: 'sa-dashboard', label: 'SuperAdmin Dashboard', route: '/superAdmin/dashboard', keywords: ['admin home'] },
                { id: 'sa-companies', label: 'Companies', route: '/superAdmin/company', keywords: ['clients', 'organizations'] },
                { id: 'candidate-feedback', label: 'Candidate Feedback', route: '/company/view-interview/candidate-feedback', keywords: ['feedback', 'candidate feedback'] },
                { id: 'company-management', label: 'Company Management', route: '/company/company-management', keywords: ['manage', 'roles', 'permissions', 'users', 'clients', 'organizations'] },
            ];
        }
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
                message: { type: 'plain', text: 'No problem — I won’t create the job post.', suggestions: [] }
            });
        }

        

        // 2. Check for Job Creation Intent (explicit commands like "create job post")
        const isJobCreationCommand =
            (query.startsWith('create') || query.startsWith('post ')) &&
            query.includes('job');

        if (isJobCreationCommand) {
            if (!this.openaiApiKey) {
                const jobTarget = this.targets.find(t => t.id === 'jobs');

                if (jobTarget) {
                    return of({
                        intent: 'navigate',
                        navigation: { targetId: jobTarget.id, confidence: 1 },
                        message: {
                            type: 'plain',
                            text: 'AI job-post creation is not configured, so I’ll open the job posting page for you instead.',
                            suggestions: []
                        }
                    });
                }

                return of({
                    intent: 'answer',
                    navigation: { targetId: null, confidence: 1 },
                    message: {
                        type: 'plain',
                        text: 'AI job-post creation is not configured. Please add your AI API key in Chatbot Settings if you want me to draft job posts automatically.',
                        suggestions: []
                    }
                });
            }
            return this.createJobPostWithAI(text);
        }

       // Ask a question: show persona specific FAQs as suggestions
        if (query === 'ask a question') {
            const personaFaqs = this.faqs.filter(f =>
                f.userType === this.currentUserType || f.userType === 'general'
            );
            const topFaqs = personaFaqs.slice(0, 6); 
            return of({
                intent: 'answer',
                navigation: { targetId: null, confidence: 1 },
                message: {
                    type: 'plain',
                    text: 'Here are a few common questions. Pick one:',
                    suggestions: topFaqs.map(f => f.question)
                }
            });
        }

        // 3. FAQ matching
        const faqMatch = this.findFaqMatch(query);
        if (faqMatch) {
            return of({
                intent: 'answer',
                navigation: { targetId: null, confidence: 1 },
                message: {
                    type: 'plain',
                    text: faqMatch.answer,
                    suggestions: []
                }
            });
        }
        

         // 4. Check for navigation intent
        const navMatch = this.findNavigationTarget(query);
        if (navMatch) {
            return of({
                intent: 'navigate',
                navigation: { targetId: navMatch.id, confidence: 0.9 },
                message: { type: 'plain', text: `Sure — taking you to ${navMatch.label}.`, suggestions: [] }
            });
        }

        
        // 5. Help/Answer
        if (query.includes('help')) {
            return of({
                intent: 'answer',
                navigation: { targetId: null, confidence: 1 },
                message: {
                    type: 'plain',
                    text: 'I can help with quick questions, navigation, and (for companies) creating job posts. Try “Would you like to ask a question?” or “Would you like to go to your dashboard?”',
                    suggestions: ['ask a question', 'go to dashboard']
                }
            });
        }

        // 6. Unknown fallback
        return of({
            intent: 'unknown',
            navigation: { targetId: null, confidence: 0 },
            message: {
                type: 'plain',
                text: "I didn’t quite catch that. Try choosing one of the options below, or ask a question.",
                suggestions: []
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
                    const title = jobData.title?.trim() || 'Untitled Job';

                    this.pendingJobPost = jobData;
                    return {
                        intent: 'answer',
                        navigation: { targetId: null, confidence: 1 },
                        message: {
                            type: 'plain',
                            text: `I drafted a job post for “${title}”. Would you like me to create it now?`,

                            suggestions: ['Yes', 'No']
                        }
                    } as ChatbotResponse;
                } catch (e) {
                    return {
                        intent: 'answer',
                        navigation: { targetId: null, confidence: 0 },
                        message: { type: 'plain', text: 'I couldn’t read the AI response. Please try again.', suggestions: [] }
                    } as ChatbotResponse;
                }
            }),
            catchError(err => {
                console.error('AI API Error:', err);

                // If AI-based job creation fails for any reason, fall back to the manual job posting flow.
                const jobTarget = this.targets.find(t => t.id === 'jobs');

                if (jobTarget) {
                    return of({
                        intent: 'navigate',
                        navigation: { targetId: jobTarget.id, confidence: 1 },
                        message: {
                            type: 'plain',
                            text: 'I couldn’t create it automatically. I’ll open the job posting page so you can finish it manually.',
                            suggestions: []
                        }
                    } as ChatbotResponse);
                }

                return of({
                    intent: 'answer',
                    navigation: { targetId: null, confidence: 0 },
                    message: {
                        type: 'plain',
                        text: 'I couldn’t create the job automatically. Please create it from the Jobs page.',
                        suggestions: []
                    }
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
                    message: { type: 'plain', text: 'Done — your job post has been created.', suggestions: ['go to dashboard'] }
                } as ChatbotResponse;
            }),
            catchError(err => {
                return of({
                    intent: 'navigate',
                    navigation: { targetId: 'jobs', confidence: 1 },
                    message: { type: 'plain', text: 'I couldn’t create it automatically. I’ll open the job posting page so you can finish it manually.', suggestions: [] }
                } as ChatbotResponse);
            })
        );
    }

    private findFaqMatch(query: string): FAQItem | null {
        const q = query.toLowerCase();
        const tokens = q.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(t => t.length > 2);

        let best: { item: FAQItem; score: number } | null = null;

        // Only consider FAQs for the current persona
        const scopedFaqs = this.faqs.filter(f =>
            f.userType === this.currentUserType || f.userType === 'general'
        );

        for (const item of scopedFaqs) {
            const text = (item.question + ' ' + item.answer + ' ' + item.category + ' ' + item.userType).toLowerCase();
            let score = 0;
            for (const token of tokens) {
                if (text.includes(token)) {
                    score++;
                }
            }

            if (!best || score > best.score) {
                best = { item, score };
            }
        }

        // Require at least a couple of overlapping words to avoid bad matches
        if (best && best.score >= 2) {
            return best.item;
        }
        return null;
    }
    private findNavigationTarget(query: string): NavigationTarget | null {
        const cleaned = query.toLowerCase().trim();

        // If the user uses a command- go to dashboard, strip the verb part.
        const commandMatch = cleaned.match(/^(go to|open|navigate to|show|view)\s+(.+)/);
        const targetText = commandMatch ? commandMatch[2] : cleaned;

        if (!targetText) {
            return null;
        }

        const tokens = targetText
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter(t => t.length > 1);

        let best: { target: NavigationTarget; score: number } | null = null;

        for (const t of this.targets) {
            const haystack = (t.label + ' ' + t.route + ' ' + t.keywords.join(' ')).toLowerCase();
            let score = 0;

            for (const token of tokens) {
                if (haystack.includes(token)) {
                    score++;
                }
            }

            if (!best || score > best.score) {
                best = { target: t, score };
            }
        }

        if (best && best.score > 0) {
            return best.target;
        }

        return null;
    }


    private isNavigationCommand(query: string): boolean {
        return /^(go|open|navigate|show|view)\b/.test(query);
    }
    private isQuestion(query: string): boolean {
        return /^(what|how|why|when|where|can|is|do|does|should)\b/i.test(query);
    }

    getNavigationTargets(): NavigationTarget[] {
        return this.targets;
    }

    scanRoutes() { }
}
