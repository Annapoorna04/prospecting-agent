import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CandidateService } from '../../../candidate.service';
import { CandidatePayload, UserSkill } from '../../../candidate';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../../../core/store/core.state';
import { selectMasterData } from '../../../../../core/store/master-data/master-data.selectors';
import { ISkill } from '../../../../../shared/models/master-data.model';
import { CommonService } from '../../../../../shared/services/common.service';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

interface SkillQuiz {
  skillId: number;
  skillName: string;
  questions: QuizQuestion[];
  timeLimit: number; 
  passingScore: number; 
}

@Component({
  selector: 'hb-skill-verification-dashboard',
  templateUrl: './skill-verification-dashboard.component.html',
  styleUrls: ['./skill-verification-dashboard.component.scss']
})
export class SkillVerificationDashboardComponent implements OnInit {
  availableSkills: UserSkill[] = [];
  verifiedSkills: any[] = [];
  allUserSkills: UserSkill[] = [];
  loading: boolean = false;
  masterData: any = null;
  currentUserId: number = 0;
  quizStartDate: string = '';
  
  selectedSkill: UserSkill | null = null;
  isModalOpen: boolean = false;
  
  currentQuiz: SkillQuiz | null = null;
  currentQuestionIndex: number = 0;
  selectedAnswer: number | null = null;
  userAnswers: number[] = [];
  quizStarted: boolean = false;
  isQuizCompleted: boolean = false;
  score: number = 0;
  quizLoading: boolean = false;

  constructor(
    private router: Router,
    private candidateService: CandidateService,
    private store: Store<IAppState>,
    private commonService: CommonService,
  ) {}

  ngOnInit(): void {
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData;
      this.fetchUserSkills();
    });
  }


  fetchUserSkills(): void {
    this.loading = true;
    this.candidateService.getCandidateData().subscribe({
      next: (response: CandidatePayload) => {
        if (response && response.data && response.data.userSkills) {
          this.currentUserId = response.data.userID || 0; 
          this.allUserSkills = response.data.userSkills.map(skill => ({
            ...skill,
            skillName: skill.skillName || this.getSkillNameById(skill.skillID)
          }));
          
          this.fetchVerifiedSkills();
        }
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
      }
    });
  }

  fetchVerifiedSkills(): void {
    if (this.currentUserId === 0) {
      this.filterSkills();
      return;
    }
    
    this.candidateService.getSkillVerification(this.currentUserId).subscribe({
      next: (response: any) => {
        if (response && response.success && response.data) {
          this.verifiedSkills = response.data;
        } else {
          this.verifiedSkills = [];
        }
        this.filterSkills();
      },
      error: (error: any) => {
        this.verifiedSkills = [];
        this.filterSkills();
      }
    });
  }

  filterSkills(): void {
    const verifiedSkillNames = this.verifiedSkills.map((skill: any) => 
      skill.skillName?.toLowerCase() || ''
    );
    
    this.availableSkills = this.allUserSkills.filter(skill => 
      skill.skillName && !verifiedSkillNames.includes(skill.skillName.toLowerCase())
    );
  }

  hasVerifiedSkills(): boolean {
    return this.verifiedSkills && this.verifiedSkills.length > 0;
  }

  getSkillNameById(skillId: number): string {
    if (this.masterData && this.masterData.skills) {
      const skill = this.masterData.skills.find((s: ISkill) => s.skillID === skillId);
      return skill ? skill.skillName : `Skill ${skillId}`;
    }
    return `Skill ${skillId}`;
  }

  getSkillLevel(yearsOfExperience: number): string {
    if (yearsOfExperience >= 5) {
      return 'Expert';
    } else if (yearsOfExperience >= 3) {
      return 'Advanced';
    } else if (yearsOfExperience >= 1) {
      return 'Intermediate';
    } else {
      return 'Beginner';
    }
  }

  startSkillQuiz(skill: UserSkill): void {
    this.selectedSkill = skill;
    this.isModalOpen = true;
    this.quizStartDate = new Date().toISOString();
    this.resetQuiz();
    this.loadQuiz();
  }

  closeQuizModal(): void {
    this.isModalOpen = false;
    this.selectedSkill = null;
  }


  loadQuiz(): void {
    this.quizLoading = true;
    this.candidateService.getSkillQuestions({ skillName: this.selectedSkill?.skillName || '' }).subscribe({
      next: (response: any) => {
        if (response && response.data && response.data.questions) {
          this.currentQuiz = {
            skillId: this.selectedSkill?.skillID || 0,
            skillName: response.data.skillName || this.selectedSkill?.skillName || '',
            questions: response.data.questions.map((q: any, index: number) => ({
              id: index + 1,
              question: q.question,
              options: [q.optionA, q.optionB, q.optionC, q.optionD].filter(opt => opt),
              correctAnswer: this.getCorrectAnswerIndex(q.correctAnswer), 
              explanation: q.explanation || ''
            })),
            timeLimit: 15,
            passingScore: 70 
          };
          this.startQuiz();
        } else {
          if (this.currentQuiz) {
            this.startQuiz();
          }
        }
        this.quizLoading = false;
        if (!this.currentQuiz) {
          this.closeQuizModal();
        }
      },
      error: (error: any) => {
        if (this.currentQuiz) {
          this.startQuiz();
        }
        this.quizLoading = false;
        if (!this.currentQuiz) {
          this.closeQuizModal();
        }
      }
    });
  }

  getCorrectAnswerIndex(correctAnswer: string): number {
    switch (correctAnswer?.toUpperCase()) {
      case 'A': return 0;
      case 'B': return 1;
      case 'C': return 2;
      case 'D': return 3;
      default: return 0;
    }
  }

  resetQuiz(): void {
    this.currentQuestionIndex = 0;
    this.selectedAnswer = null;
    this.userAnswers = [];
    this.quizStarted = false;
    this.isQuizCompleted = false;
    this.score = 0;
  }

  startQuiz(): void {
    this.quizStarted = true;
  }

  selectAnswer(answerIndex: number): void {
    this.selectedAnswer = answerIndex;
  }

  nextQuestion(): void {
    if (this.selectedAnswer !== null) {
      this.userAnswers[this.currentQuestionIndex] = this.selectedAnswer;
    }

    if (this.currentQuiz && this.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
      this.currentQuestionIndex++;
      this.selectedAnswer = this.userAnswers[this.currentQuestionIndex] ?? null;
    } else {
      this.submitQuiz();
    }
  }

  previousQuestion(): void {
    if (this.currentQuestionIndex > 0) {
      this.currentQuestionIndex--;
      this.selectedAnswer = this.userAnswers[this.currentQuestionIndex] ?? null;
    }
  }

  submitQuiz(): void {
    this.isQuizCompleted = true;
    this.calculateScore();
    
    if (this.selectedSkill && this.currentUserId && this.selectedSkill.skillName) {
      const payload = {
        userID: this.currentUserId,
        skillName: this.selectedSkill.skillName,
        skillScore: Math.round(this.score),
        skillTestDate: this.quizStartDate
      };
      
      this.candidateService.setSkillVerification(payload).subscribe({
        next: (response: any) => {
          this.onQuizCompleted({
            skill: this.selectedSkill!,
            score: this.score,
            passed: this.isPassed()
          });
        },
        error: (error: any) => {
          this.onQuizCompleted({
            skill: this.selectedSkill!,
            score: this.score,
            passed: this.isPassed()
          });
        }
      });
    }
  }

  calculateScore(): void {
    if (!this.currentQuiz) return;
    
    let correctAnswers = 0;
    this.currentQuiz.questions.forEach((question, index) => {
      if (this.userAnswers[index] === question.correctAnswer) {
        correctAnswers++;
      }
    });
    this.score = (correctAnswers / this.currentQuiz.questions.length) * 100;
  }

  getCurrentQuestion(): QuizQuestion | null {
    if (!this.currentQuiz || !this.currentQuiz.questions) return null;
    return this.currentQuiz.questions[this.currentQuestionIndex] || null;
  }

  get questionsLength(): number {
    return this.currentQuiz?.questions?.length || 0;
  }

  isPassed(): boolean {
    return this.score >= (this.currentQuiz?.passingScore || 0);
  }

  getScoreColor(): string {
    if (this.isPassed()) {
      return '#22BD52'; 
    } else {
      return '#EF4444'; 
    }
  }

  onQuizCompleted(event: {skill: UserSkill, score: number, passed: boolean}): void {
    this.fetchVerifiedSkills();
  }

  onViewAll(): void {
    this.router.navigate(['/jobseeker/skill-verification']);
  }

  get String() {
    return String;
  }

  get Math() {
    return Math;
  }
}
