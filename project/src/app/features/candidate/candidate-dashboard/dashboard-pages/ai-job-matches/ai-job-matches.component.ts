import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import moment from 'moment';
import { CandidateService } from '../../../candidate.service';
import { JobSearcher } from '../../../candidate';

@Component({
  selector: 'hb-ai-job-matches',
  templateUrl: './ai-job-matches.component.html',
  styleUrls: ['./ai-job-matches.component.scss']
})
export class AiJobMatchesComponent implements OnInit {
  jobMatches: any[] = [];

  constructor(
    private candidateService: CandidateService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadJobMatches();
  }

  loadJobMatches(): void {
    
    // Prepare the payload for the API - matching job search screen exactly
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
      pageOffSet: 1,
      sortByNew: false,
      companyCode: null,
      userID: this.candidateService.getUserID(),
      searchParam: '',
      sortBy: 'matchPercentage', // Server-side sort by best match
      sortOrder: 'desc', // Highest match first
      jobPostedTime: '6months' // Show jobs from last 6 months
    };
    
    console.log('AI Job Matches Payload:', payload);

    this.candidateService.searchBestMatchWithCache(payload).subscribe({
      next: (response) => {
        console.log('AI Job Matches API Response:', response);
        console.log('Total jobs received:', response?.data?.searchJobDataList?.length);
        
        if (response.success && response.data.searchJobDataList) {
          // Sort by match percentage (highest first) to get BEST matches
          const sortedJobs = response.data.searchJobDataList.sort((a: any, b: any) => {
            const matchA = (a as any).matchPercentage || 0;
            const matchB = (b as any).matchPercentage || 0;
            return matchB - matchA; // Descending order (highest match first)
          });
          
          // Take only top 10 best matches
          const top10Jobs = sortedJobs.slice(0, 10);
          
          console.log('Top 10 best matches:', top10Jobs.map((j: any) => ({ 
            title: j.title, 
            matchPercentage: j.matchPercentage,
            jobPostID: j.jobPostID 
          })));
          
          this.jobMatches = top10Jobs.map((job: any) => ({
            ...job,
            // Format the posted date
            formattedPostedDate: moment(job.postedDate).fromNow(),
            
            // Format the salary/compensation
            formattedSalary: this.formatSalary(job.compensation, job.payScalePeriod),
            
            // Format location
            locationString: job.location && job.location.length > 0 
              ? job.location.join(', ') 
              : 'Location not specified',
            
            // Map modeOfWork number to label
            modeOfWorkLabel: this.getModeOfWorkLabel(job.modeOfWork),
            
            // Use jobSkills from API
            skills: job.jobSkills || [],
            
            // Show only first 3 skills
            skillsPreview: job.jobSkills ? job.jobSkills.slice(0, 3) : [],
            hasMoreSkills: job.jobSkills && job.jobSkills.length > 3,
            moreSkillsCount: job.jobSkills ? job.jobSkills.length - 3 : 0,
            
            // Match percentage from API
            matchPercentage: Math.round(job.matchPercentage || 0),
            
            // Saved and applied status from API
            isSaved: job.isSaved || false,
            isApplied: job.isApplied || false,
            
            // Company logo URL
            companyLogoUrl: this.getCompanyLogoUrl(job.companyName),
            
            // Additional useful fields
            jobTypeLabel: job.jobType,
            rounds: job.rounds,
            currentRound: job.currentRound,
            jobPostCode: job.jobPostCode,
            isVerifiedCandidate: job.isVerifiedCandidate,
            matchedSkills: job.matchedSkills || [],
            userSkills: job.userSkills || [],
            
            // Dynamic match reasons based on what's actually matched
            matchReasons: this.getMatchReasons(job)
          }));
        }
      },
      error: (error) => {
        console.error('Error loading job matches:', error);
        // Optionally show an error message to the user
      }
    });
  }

  formatSalary(compensation: number, payScalePeriod: number): string {
    if (!compensation) return 'Salary not specified';
    
    const formattedAmount = `$${compensation.toLocaleString()}`;
    
    // Map payScalePeriod to readable format
    // 1 = Hourly, 2 = Daily, 3 = Monthly, 4 = Yearly
    const periodMap: { [key: number]: string } = {
      1: 'per hour',
      2: 'per day',
      3: 'per month',
      4: 'per year'
    };
    
    const period = periodMap[payScalePeriod] || '';
    return period ? `${formattedAmount} ${period}` : formattedAmount;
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
    if (!companyName) return '?';
    
    // Split by spaces and get first letter of each word
    const words = companyName.trim().split(/\s+/);
    
    if (words.length === 1) {
      // Single word: take first 2 characters
      return companyName.substring(0, 2).toUpperCase();
    } else {
      // Multiple words: take first letter of first 2 words
      return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }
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
    // Set fallback to initials avatar when image fails to load
    event.target.src = this.getCompanyInitialsAvatar(job.companyName);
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
    if (!job.isApplied) {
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
          job.isApplied = true;
          job.jobAppliedID = response.jobAppliedID;
          console.log('Applied to job successfully');
          // Optionally show success message to user
        },
        error: (error) => {
          console.error('Error applying to job:', error);
          // Optionally show error message to user
        }
      });
    }
  }

  viewAllJobs(): void {
    // Navigate to AI job matches page with location-based filtering
    this.router.navigate(['/jobseeker/ai-job-matches']);
  }
}