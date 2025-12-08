import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface FreelancerInterviewCreateRequest {
  freelancerUserID: number;
  interviewType: number; // 1 = BotInterview, 2 = CodingInterview
  scheduledBy: number;
  startTime: Date;
  skillIDs: number[];
}

export interface FreelancerInterviewRescheduleRequest {
  freelancerInterviewScheduleID: number;
  newStartTime: Date;
  rescheduledBy: number;
}

export interface FreelancerInterviewSchedule {
  freelancerInterviewScheduleID: number;
  freelancerUserID: number;
  freelancerName: string;
  freelancerEmail: string;
  interviewType: number;
  scheduledBy: number;
  scheduledByName: string;
  scheduledDate: Date;
  startTime: Date;
  endTime: Date;
  status: string;
  interviewToken: string;
  expiryDate: Date;
  skills: FreelancerInterviewSkill[];
  results: FreelancerInterviewResult[];
}

export interface FreelancerInterviewSkill {
  freelancerInterviewSkillID: number;
  freelancerInterviewScheduleID: number;
  skillID: number;
  skillName: string;
  beginnerQuestions: number;
  intermediateQuestions: number;
  expertQuestions: number;
  totalQuestions: number;
}

export interface FreelancerInterviewResult {
  freelancerInterviewResultID: number;
  freelancerInterviewScheduleID: number;
  interviewType: number;
  skillID?: number;
  skillName?: string;
  questionID?: number;
  score: number;
  totalScore: number;
  passedStatus: string;
  completedDate?: Date;
  recordingUrl?: string;
  violationCount: number;
  violationDetails?: string;
  percentage: number;
}

export interface FreelancerInterviewHistory {
  freelancerUserID: number;
  freelancerName: string;
  interviews: FreelancerInterviewSchedule[];
  totalInterviews: number;
  completedInterviews: number;
  passedInterviews: number;
  failedInterviews: number;
}

export interface FreelancerInterviewConfig {
  botInterview: BotInterviewConfig;
  codingInterview: CodingInterviewConfig;
  violations: ViolationConfig;
}

export interface BotInterviewConfig {
  beginnerQuestions?: number;
  intermediateQuestions?: number;
  expertQuestions?: number;
  BeginnerQuestions?: number;
  IntermediateQuestions?: number;
  ExpertQuestions?: number;
  beginnerWeightage?: number;
  intermediateWeightage?: number;
  expertWeightage?: number;
  BeginnerWeightage?: number;
  IntermediateWeightage?: number;
  ExpertWeightage?: number;
  beginnerTimeDuration?: number;
  intermediateTimeDuration?: number;
  expertTimeDuration?: number;
  BeginnerTimeDuration?: number;
  IntermediateTimeDuration?: number;
  ExpertTimeDuration?: number;
  passPercentage?: number;
  PassPercentage?: number;
  interviewWindowHours?: number;
  InterviewWindowHours?: number;
  facialTracking?: boolean;
  FacialTracking?: boolean;
}

export interface CodingInterviewConfig {
  totalQuestions: number;
  easyQuestions: number;
  mediumQuestions: number;
  hardQuestions: number;
  timePerQuestionMinutes: number;
  passPercentage: number;
  interviewWindowHours: number;
  allowedLanguages: string[];
  codeExecutionEnabled: boolean;
}

export interface ViolationConfig {
  maxFaceNotDetected: number;
  maxMultipleFaces: number;
  maxTabSwitch: number;
  maxCopyPaste: number;
  warningThreshold: number;
  autoFailOnExceed: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class FreelancerInterviewService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  scheduleBoInterview(request: FreelancerInterviewCreateRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/FreelancerInterview/ScheduleBotInterview`, request);
  }

  rescheduleInterview(request: FreelancerInterviewRescheduleRequest): Observable<any> {
    return this.http.put(`${this.baseUrl}/FreelancerInterview/Reschedule`, request);
  }

  getInterviewByToken(token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetByToken/${token}`);
  }

  getInterviewById(scheduleId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetById/${scheduleId}`);
  }

  getInterviewsByFreelancerId(freelancerUserId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetByFreelancerID/${freelancerUserId}`);
  }

  getInterviewHistory(freelancerUserId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetHistory/${freelancerUserId}`);
  }

  getConfiguration(): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetConfiguration`);
  }

  cancelInterview(scheduleId: number, cancelledBy: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/FreelancerInterview/Cancel/${scheduleId}?cancelledBy=${cancelledBy}`);
  }

  getQuestions(scheduleId: number, skillId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetQuestions/${scheduleId}/${skillId}`);
  }

  submitAnswer(freelancerBotInterviewQuestionID: number, answerID: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/FreelancerInterview/SubmitAnswer`, {
      freelancerBotInterviewQuestionID,
      answerID
    });
  }

  completeInterview(scheduleId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/FreelancerInterview/CompleteInterview/${scheduleId}`, {});
  }

  recordViolation(violation: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/FreelancerInterview/RecordViolation`, violation);
  }

  getViolations(scheduleId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetViolations/${scheduleId}`);
  }

  getViolationCount(scheduleId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetViolationCount/${scheduleId}`);
  }

  saveRecordingUrl(scheduleId: number, recordingUrl: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/FreelancerInterview/SaveRecordingUrl`, {
      freelancerInterviewScheduleID: scheduleId,
      recordingUrl: recordingUrl
    });
  }

  getRecordingUrl(scheduleId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetRecordingUrl/${scheduleId}`);
  }

  // NEW: Match candidate flow
  getBotQuestions(token: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetBotQuestions?token=${token}`);
  }

  submitBotInterview(token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/FreelancerInterview/SubmitBotInterview`, { token });
  }

  submitAnswerWithToken(freelancerBotInterviewQuestionID: number, answerID: number | null, token: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/FreelancerInterview/SubmitAnswerWithToken`, {
      freelancerBotInterviewQuestionID,
      answerID,
      token
    });
  }

  getBotInterviewDetails(scheduleId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetBotInterviewDetails/${scheduleId}`);
  }

  getLatestCompletedBotInterviewScheduleId(freelancerUserId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/FreelancerInterview/GetLatestCompletedBotInterviewScheduleId/${freelancerUserId}`);
  }
}

