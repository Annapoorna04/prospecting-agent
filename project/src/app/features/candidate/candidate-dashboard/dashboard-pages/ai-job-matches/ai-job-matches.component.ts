import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import moment from 'moment';
import { CandidateService } from '../../../candidate.service';
import { JobSearcher } from '../../../candidate';
import { firstValueFrom } from 'rxjs';
import { CurrencyCode } from '../../../../company/job-post/enums/job-masters-enum';

@Component({
  selector: 'hb-ai-job-matches',
  templateUrl: './ai-job-matches.component.html',
  styleUrls: ['./ai-job-matches.component.scss']
})
export class AiJobMatchesComponent implements OnInit {
  jobMatches: any[] = [];
  applyingJobIds: Set<number> = new Set(); 

  constructor(
    private candidateService: CandidateService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadJobMatches();
  }

  async loadJobMatches(): Promise<void> {
    const collected: any[] = [];
    let page = 1;
    let totalPages = 1;

    while (collected.length < 10 && page <= totalPages) {
      const payload: JobSearcher = {
        jobTitle: null,
        cityID: [],
        countryID: 0,
        minSalary: 0,
        maxSalary: null,
        maxExp: null,
        minExp: 0,
        modeOfWork: [],
        jobTypeID: [],
        pageOffSet: page,
        sortByNew: false,
        companyCode: null,
        userID: this.candidateService.getUserID(),
        searchParam: '',
        sortBy: 'matchPercentage',
        sortOrder: 'desc',
        jobPostedTime: '6months',
        pageSize: 10
      };

      try {
        const response: any = await firstValueFrom(this.candidateService.searchBestMatchWithCache(payload));
        if (response?.success && response?.data?.searchJobDataList) {
          totalPages = response?.data?.totalPages || totalPages || 1;
          const pageJobs = (response.data.searchJobDataList as any[]).filter(j => {
            return !(j.isApplied || this.candidateService.isJobLocallyApplied(j.jobPostID));
          });
          collected.push(...pageJobs);
        }
      } catch (err) {
        console.error('Error loading job matches page', page, err);
        break;
      }

      page += 1;
      if (page > 5) break; 
    }

    const top10Jobs = collected
      .sort((a: any, b: any) => ((b.matchPercentage || 0) - (a.matchPercentage || 0)))
      .slice(0, 10);

    this.jobMatches = top10Jobs.map((job: any) => ({
      ...job,
      formattedPostedDate: moment(job.postedDate).fromNow(),
      formattedSalary: this.formatSalary(job.minPay, job.maxPay, job.payScalePeriod, job.currency),
      locationString: job.location && job.location.length > 0 ? job.location.join(', ') : 'Location not specified',
      modeOfWorkLabel: this.getModeOfWorkLabel(job.modeOfWork),
      skills: job.jobSkills || [],
      skillsPreview: job.jobSkills ? job.jobSkills.slice(0, 3) : [],
      hasMoreSkills: job.jobSkills && job.jobSkills.length > 3,
      moreSkillsCount: job.jobSkills ? job.jobSkills.length - 3 : 0,
      matchPercentage: Math.round(job.matchPercentage || 0),
      isSaved: job.isSaved || false,
      isApplied: this.candidateService.isJobLocallyApplied(job.jobPostID) || job.isApplied || false,
      companyLogoUrl: this.getCompanyLogoUrl(job.companyName),
      jobTypeLabel: job.jobType,
      rounds: job.rounds,
      currentRound: job.currentRound,
      jobPostCode: job.jobPostCode,
      isVerifiedCandidate: job.isVerifiedCandidate,
      matchedSkills: job.matchedSkills || [],
      userSkills: job.userSkills || [],
      matchReasons: this.getMatchReasons(job)
    }));
  }

  getCurrencySymbol(currency?: string): string {
    if (!currency) {
      return '$'; 
    }
    
    const normalizedCurrency = currency.toString().toUpperCase().trim();
    
    switch (normalizedCurrency) {
      case CurrencyCode.INR:
      case 'INR':
      case '2':
        return '₹';
      case CurrencyCode.USD:
      case 'USD':
      case '1':
        return '$';
      case CurrencyCode.AED:
      case 'AED':
      case '3':
        return 'AED ';
      default:
        return '$'; 
    }
  }

  formatSalary(minPay: number, maxPay: number, payScalePeriod: number, currency?: string): string {
    if (!minPay && !maxPay) return 'Salary not specified';

    const currencySymbol = this.getCurrencySymbol(currency);
    const periodMap: { [key: number]: string } = {
      1: 'per hour',
      2: 'per day',
      3: 'per month',
      4: 'per year'
    };

    const period = periodMap[payScalePeriod] || '';

    if (minPay && maxPay && minPay !== maxPay) {
      const formattedMin = `${currencySymbol}${minPay.toLocaleString()}`;
      const formattedMax = `${currencySymbol}${maxPay.toLocaleString()}`;
      return period ? `${formattedMin}-${formattedMax} ${period}` : `${formattedMin}-${formattedMax}`;
    } else {
      const amount = minPay || maxPay;
      const formattedAmount = `${currencySymbol}${amount.toLocaleString()}`;
      return period ? `${formattedAmount} ${period}` : formattedAmount;
    }
  }

  getModeOfWorkLabel(modeOfWork: number): string {
    const modeMap: { [key: number]: string } = {
      1: 'On-site',
      2: 'Remote',
      3: 'Hybrid'
    };

    return modeMap[modeOfWork] || 'Mode not specified';
  }

  getCompanyLogoUrl(companyName: string): string {
    return 'assets/images/dummy-company-logo.png';
  }

  getCompanyInitials(companyName: string): string {
    if (!companyName || companyName.trim() === '') return '';

    const cleanName = companyName.trim().replace(/\s+/g, ' ');
    const words = cleanName.split(' ').filter(word => word.length > 0);

    if (words.length >= 2) {
      const firstInitial = words[0][0] || '';
      const secondInitial = words[1][0] || '';
      return (firstInitial + secondInitial).toUpperCase();
    } else if (words.length === 1 && words[0].length >= 2) {
      return words[0].substring(0, 2).toUpperCase();
    } else if (words.length === 1 && words[0].length === 1) {
      return (words[0] + words[0]).toUpperCase();
    }

    return '';
  }

  getCompanyInitialsAvatar(companyName: string): string {
    const initials = this.getCompanyInitials(companyName);
    const backgroundColor = this.getColorFromString(companyName);

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
        <rect width="48" height="48" fill="${backgroundColor}" rx="6"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" 
              fill="white" font-family="Arial, sans-serif" font-size="18" font-weight="600">
          ${initials}
        </text>
      </svg>
    `;

    return 'data:image/svg+xml;base64,' + btoa(svg);
  }

  getColorFromString(str: string): string {
    if (!str) return '#6366f1'; 

    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    const colors = [
      '#6366f1', // Indigo
      '#8b5cf6', // Violet
      '#ec4899', // Pink
      '#f59e0b', // Amber
      '#10b981', // Emerald
      '#3b82f6', // Blue
      '#06b6d4', // Cyan
      '#f97316', // Orange
      '#84cc16', // Lime
      '#a855f7', // Purple
      '#14b8a6', // Teal
      '#f43f5e', // Rose
    ];

    return colors[Math.abs(hash) % colors.length];
  }

  onImageError(event: any, job: any): void {
    event.target.style.display = 'none';
  }

  getMatchReasons(job: any): string[] {
    const reasons: string[] = [];

    if (job.matchedSkills && job.matchedSkills.length > 0) {
      reasons.push('Skills');
    }

    if (job.location && job.location.length > 0) {
      reasons.push('Location');
    }

    if (job.jobSkills && job.jobSkills.length > 0 && !reasons.includes('Skills')) {
      reasons.push('Skills');
    }

    if (job.rounds) {
      reasons.push('Experience');
    }

    if (reasons.length === 0) {
      return ['Experience', 'Skills', 'Location', 'Education'];
    }

    if (reasons.length > 0 && !reasons.includes('Education')) {
      reasons.push('Education');
    }

    return reasons;
  }

  viewJobDetails(jobId: number): void {
    this.router.navigate(['/jobseeker/view-job-details', jobId]);
  }

  saveJob(job: any): void {
    const newSavedState = !job.isSaved;

    const payload = {
      userID: this.candidateService.getUserID(),
      jobPostID: job.jobPostID,
      createdBy: this.candidateService.getUserEmail(),
      createdDate: new Date().toISOString(),
      isActive: true
    };

    if (newSavedState) {
      this.candidateService.saveJob(payload).subscribe({
        next: (response) => {
          job.isSaved = true;
          job.userSavedJobPostID = response.userSavedJobPostID;
          console.log('Job saved successfully');
        },
        error: (error) => {
          console.error('Error saving job:', error);
        }
      });
    } else {
      if (job.userSavedJobPostID) {
        this.candidateService.deleteSavedJob(job.userSavedJobPostID).subscribe({
          next: (response) => {
            job.isSaved = false;
            job.userSavedJobPostID = null;
            console.log('Job unsaved successfully');
          },
          error: (error) => {
            console.error('Error unsaving job:', error);  
          }
        });
      } else {
        job.isSaved = false;
      }
    }
  }

  applyToJob(job: any): void {
    if (job.isApplied || this.applyingJobIds.has(job.jobPostID)) {
      return;
    }

    this.applyingJobIds.add(job.jobPostID);
    const payload = {
      userID: this.candidateService.getUserID(),
      jobPostID: job.jobPostID,
      createdBy: this.candidateService.getUserEmail(),
      createdDate: new Date().toISOString(),
      isActive: true,
      status: 'Applied'
    };

    this.candidateService.applyJob(payload).subscribe({
      next: (response) => {
        this.applyingJobIds.delete(job.jobPostID);

        this.jobMatches = this.jobMatches.filter(jm => jm.jobPostID !== job.jobPostID);

        if (this.jobMatches.length < 10) {
          this.loadJobMatches();
        }

        console.log('Applied to job successfully');
      },
      error: (error) => {
        this.applyingJobIds.delete(job.jobPostID);
        this.candidateService.markJobAsLocallyApplied(job.jobPostID);
        job.isApplied = true;
        console.error('Error applying to job:', error);
      }
    });
  }

  viewAllJobs(): void {
    this.router.navigate(['/jobseeker/ai-job-matches']);
  }
}