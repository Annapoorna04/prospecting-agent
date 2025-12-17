import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DateTime } from 'luxon';
import { CandidateService } from '../../../candidate.service';
import { JobSearcher } from '../../../candidate';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'hb-ai-job-matches',
  templateUrl: './ai-job-matches.component.html',
  styleUrls: ['./ai-job-matches.component.scss']
})
export class AiJobMatchesComponent implements OnInit {
  jobMatches: any[] = [];
  applyingJobIds: Set<number> = new Set(); // Track which jobs are currently being applied to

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
        jobPostedTime: '6months'
      };

      try {
        const response: any = await firstValueFrom(this.candidateService.searchBestMatchWithCache(payload));
        if (response?.success && response?.data?.searchJobDataList) {
          totalPages = response?.data?.totalPages || totalPages || 1;
          // Filter out applied jobs, but check both API response and locally applied jobs
          const pageJobs = (response.data.searchJobDataList as any[]).filter(j => {
            // Don't filter out if it's locally applied (preserve it to show "Applied" button)
            // Only filter out if API says it's applied AND it's not in our local tracking
            return !(j.isApplied && !this.candidateService.isJobLocallyApplied(j.jobPostID));
          });
          collected.push(...pageJobs);
        }
      } catch (err) {
        console.error('Error loading job matches page', page, err);
        break;
      }

      page += 1;
      if (page > 5) break; // safety cap
    }

    const top10Jobs = collected
      .sort((a: any, b: any) => ((b.matchPercentage || 0) - (a.matchPercentage || 0)))
      .slice(0, 10);

    this.jobMatches = top10Jobs.map((job: any) => ({
      ...job,
      formattedPostedDate: (typeof job.postedDate === 'string' ? DateTime.fromISO(job.postedDate).toRelative() : DateTime.fromJSDate(job.postedDate).toRelative()) || 'Recently',
      formattedSalary: this.formatSalary(job.minPay, job.maxPay, job.payScalePeriod),
      locationString: job.location && job.location.length > 0 ? job.location.join(', ') : 'Location not specified',
      modeOfWorkLabel: this.getModeOfWorkLabel(job.modeOfWork),
      skills: job.jobSkills || [],
      skillsPreview: job.jobSkills ? job.jobSkills.slice(0, 3) : [],
      hasMoreSkills: job.jobSkills && job.jobSkills.length > 3,
      moreSkillsCount: job.jobSkills ? job.jobSkills.length - 3 : 0,
      matchPercentage: Math.round(job.matchPercentage || 0),
      isSaved: job.isSaved || false,
      // Preserve locally applied state even if API returns stale data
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

  formatSalary(minPay: number, maxPay: number, payScalePeriod: number): string {
    if (!minPay && !maxPay) return 'Salary not specified';

    // Map payScalePeriod to readable format
    // 1 = Hourly, 2 = Daily, 3 = Monthly, 4 = Yearly
    const periodMap: { [key: number]: string } = {
      1: 'per hour',
      2: 'per day',
      3: 'per month',
      4: 'per year'
    };

    const period = periodMap[payScalePeriod] || '';

    if (minPay && maxPay && minPay !== maxPay) {
      const formattedMin = `$${minPay.toLocaleString()}`;
      const formattedMax = `$${maxPay.toLocaleString()}`;
      return period ? `${formattedMin}-${formattedMax} ${period}` : `${formattedMin}-${formattedMax}`;
    } else {
      const amount = minPay || maxPay;
      const formattedAmount = `$${amount.toLocaleString()}`;
      return period ? `${formattedAmount} ${period}` : formattedAmount;
    }
  }

  getModeOfWorkLabel(modeOfWork: number): string {
    // Map the modeOfWork number to readable label
    // 1 = On-site, 2 = Remote, 3 = Hybrid
    const modeMap: { [key: number]: string } = {
      1: 'On-site',
      2: 'Remote',
      3: 'Hybrid'
    };

    return modeMap[modeOfWork] || 'Mode not specified';
  }

  getCompanyLogoUrl(companyName: string): string {
    // You might want to get this from the API response if available
    // For now, returning a placeholder
    return 'assets/images/dummy-company-logo.png';
  }

  getCompanyInitials(companyName: string): string {
    if (!companyName || companyName.trim() === '') return '';

    // Clean the company name by trimming and removing extra spaces
    const cleanName = companyName.trim().replace(/\s+/g, ' ');
    const words = cleanName.split(' ').filter(word => word.length > 0);

    if (words.length >= 2) {
      // Take first letter of first two words
      const firstInitial = words[0][0] || '';
      const secondInitial = words[1][0] || '';
      return (firstInitial + secondInitial).toUpperCase();
    } else if (words.length === 1 && words[0].length >= 2) {
      // Take first two letters of single word
      return words[0].substring(0, 2).toUpperCase();
    } else if (words.length === 1 && words[0].length === 1) {
      // Single character - duplicate it
      return (words[0] + words[0]).toUpperCase();
    }

    // Fallback - return empty string to show grey background
    return '';
  }

  getCompanyInitialsAvatar(companyName: string): string {
    const initials = this.getCompanyInitials(companyName);
    const backgroundColor = this.getColorFromString(companyName);

    // Generate SVG data URL with company initials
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
    // Generate a consistent color based on company name
    if (!str) return '#6366f1'; // Default indigo color

    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    // Array of pleasant colors for company avatars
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
    // Hide the image and let the initials display
    event.target.style.display = 'none';
  }

  getMatchReasons(job: any): string[] {
    const reasons: string[] = [];

    // Check if skills match
    if (job.matchedSkills && job.matchedSkills.length > 0) {
      reasons.push('Skills');
    }

    // Check if location matches (assuming user has location preferences)
    if (job.location && job.location.length > 0) {
      reasons.push('Location');
    }

    // If job skills exist, it implies skill consideration
    if (job.jobSkills && job.jobSkills.length > 0 && !reasons.includes('Skills')) {
      reasons.push('Skills');
    }

    // Add experience if rounds are defined (implies experience requirements)
    if (job.rounds) {
      reasons.push('Experience');
    }

    // Default fallback to show standard match reasons
    if (reasons.length === 0) {
      return ['Experience', 'Skills', 'Location', 'Education'];
    }

    // Add Education as a general reason if we have some matches
    if (reasons.length > 0 && !reasons.includes('Education')) {
      reasons.push('Education');
    }

    return reasons;
  }

  viewJobDetails(jobId: number): void {
    // Navigate to job details page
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
      // Save the job
      this.candidateService.saveJob(payload).subscribe({
        next: (response) => {
          job.isSaved = true;
          job.userSavedJobPostID = response.userSavedJobPostID;
          console.log('Job saved successfully');
        },
        error: (error) => {
          console.error('Error saving job:', error);
          // Optionally show error message to user
        }
      });
    } else {
      // Unsave the job
      if (job.userSavedJobPostID) {
        this.candidateService.deleteSavedJob(job.userSavedJobPostID).subscribe({
          next: (response) => {
            job.isSaved = false;
            job.userSavedJobPostID = null;
            console.log('Job unsaved successfully');
          },
          error: (error) => {
            console.error('Error unsaving job:', error);
            // Optionally show error message to user
          }
        });
      } else {
        // If no userSavedJobPostID, just toggle the state
        job.isSaved = false;
      }
    }
  }

  applyToJob(job: any): void {
    // Prevent duplicate clicks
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
        // Job is tracked in service (applied in applyJob method)
        job.isApplied = true;
        job.jobAppliedID = response.jobAppliedID;
        console.log('Applied to job successfully');
        // Optionally show success message to user
      },
      error: (error) => {
        this.applyingJobIds.delete(job.jobPostID);
        console.error('Error applying to job:', error);
        // Optionally show error message to user
      }
    });
  }

  viewAllJobs(): void {
    // Navigate to AI job matches page with location-based filtering
    this.router.navigate(['/jobseeker/ai-job-matches']);
  }
}