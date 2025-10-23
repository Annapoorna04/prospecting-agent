import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CandidateService } from '../../../candidate.service';
import { CandidatePayload, UserSkill } from '../../../candidate';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../../../core/store/core.state';
import { selectMasterData } from '../../../../../core/store/master-data/master-data.selectors';
import { ISkill } from '../../../../../shared/models/master-data.model';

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
  selector: 'hb-skill-verification-main',
  templateUrl: './skill-verification-main.component.html',
  styleUrls: ['./skill-verification-main.component.scss']
})
export class SkillVerificationMainComponent implements OnInit {
  userSkills: UserSkill[] = [];
  masterData: any = null;
  showLanding: boolean = true;
  
  selectedSkill: string = '';
  selectedSkillId: number = 0;
  currentQuiz: SkillQuiz | null = null;
  currentQuestionIndex: number = 0;
  selectedAnswer: number | null = null;
  userAnswers: number[] = [];
  quizStarted: boolean = false;
  quizCompleted: boolean = false;
  timeRemaining: number = 0;
  timer: any;
  score: number = 0;
  loading: boolean = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private candidateService: CandidateService,
    private store: Store<IAppState>
  ) {}

  ngOnInit(): void {
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData;
      this.route.params.subscribe(params => {
        if (params['skillName'] && params['skillId']) {
          this.selectedSkill = params['skillName'];
          this.selectedSkillId = +params['skillId'];
          this.showLanding = false;
          this.loadQuiz();
        } else {
          this.showLanding = true;
          this.fetchUserSkills();
        }
      });
    });
  }

  fetchUserSkills(): void {
    this.candidateService.getCandidateData().subscribe({
      next: (response: CandidatePayload) => {
        if (response && response.data && response.data.userSkills) {
          this.userSkills = response.data.userSkills.map(skill => ({
            ...skill,
            skillName: this.getSkillNameById(skill.skillID)
          }));
        }
      },
      error: (error) => {
        console.error('Error fetching user skills:', error);
      }
    });
  }

  getSkillNameById(skillId: number): string {
    if (this.masterData && this.masterData.skills) {
      const skill = this.masterData.skills.find((s: ISkill) => s.skillID === skillId);
      return skill ? skill.skillName : `Skill ${skillId}`;
    }
    return `Skill ${skillId}`;
  }

  getAvailableSkills(): UserSkill[] {
    return this.userSkills;
  }

  startSkillQuiz(skill: UserSkill): void {
    this.router.navigate(['/jobseeker/skill-verification-quiz', skill.skillName, skill.skillID]);
  }

  goToProfile(): void {
    this.router.navigate(['/jobseeker/profile']);
  }

  loadQuiz(): void {
    this.loading = true;
    
    this.candidateService.getSkillQuestions({ skillName: this.selectedSkill }).subscribe({
      next: (response) => {
        if (response && response.data) {
          this.currentQuiz = {
            skillId: this.selectedSkillId,
            skillName: this.selectedSkill,
            questions: response.data.map((q: any, index: number) => ({
              id: q.questionID || index + 1,
              question: q.questionText || q.question,
              options: q.options || [],
              correctAnswer: q.correctAnswerIndex || 0,
              explanation: q.explanation || ''
            })),
            timeLimit: response.timeLimit || 15,
            passingScore: response.passingScore || 70
          };
        }
        this.loading = false;
        if (!this.currentQuiz) {
          this.router.navigate(['/jobseeker/skill-verification']);
        }
      },
      error: (error) => {
        this.loading = false;
        if (!this.currentQuiz) {
          this.router.navigate(['/jobseeker/skill-verification']);
        }
      }
    });
  }

  startQuiz(): void {
    this.quizStarted = true;
    this.timeRemaining = this.currentQuiz?.timeLimit || 15;
    this.startTimer();
  }

  startTimer(): void {
    this.timer = setInterval(() => {
      this.timeRemaining--;
      if (this.timeRemaining <= 0) {
        this.submitQuiz();
      }
    }, 60000); 
  }

  getFormattedTime(): string {
    const minutes = Math.floor(this.timeRemaining);
    return `${minutes}:00`;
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
    this.quizCompleted = true;
    clearInterval(this.timer);
    this.calculateScore();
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

  retakeQuiz(): void {
    this.resetQuiz();
    this.startQuiz();
  }

  resetQuiz(): void {
    this.currentQuestionIndex = 0;
    this.selectedAnswer = null;
    this.userAnswers = [];
    this.quizStarted = false;
    this.quizCompleted = false;
    this.score = 0;
    this.timeRemaining = 0;
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  goBackToSkills(): void {
    this.router.navigate(['/jobseeker/skill-verification']);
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

  get String() {
    return String;
  }

  get Math() {
    return Math;
  }
}
