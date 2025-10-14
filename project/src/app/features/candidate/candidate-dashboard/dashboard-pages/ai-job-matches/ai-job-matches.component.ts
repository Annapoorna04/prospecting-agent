import { Component, OnInit } from '@angular/core';
import * as moment from 'moment';

@Component({
  selector: 'hb-ai-job-matches',
  templateUrl: './ai-job-matches.component.html',
  styleUrls: ['./ai-job-matches.component.scss']
})
export class AiJobMatchesComponent implements OnInit {
  jobMatches: any[] = [];
  loading = true;

  constructor() {}

  ngOnInit(): void {
    this.loadJobMatches();
  }

  loadJobMatches(): void {
    // Mock data for now - replace with actual service call later
    setTimeout(() => {
      this.jobMatches = [
        {
          jobPostID: '1',
          title: 'Senior AI Engineer',
          companyName: 'Oracle',
          postedDate: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
          salary: { min: 10000, max: 12000 },
          locationString: 'Asia/Dubai (EST)',
          modeOfWorkLabel: 'Remote',
          skills: ['Machine learning', 'Tensorflow', 'Python', 'AWS', 'Docker', 'Kubernetes'],
          matchPercentage: 90,
          isSaved: false,
          isApplied: false,
          companyLogoUrl: 'assets/images/dummy-company-logo.png'
        },
        {
          jobPostID: '2',
          title: 'Data Scientist',
          companyName: 'Microsoft',
          postedDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
          salary: { min: 8000, max: 10000 },
          locationString: 'New York, USA',
          modeOfWorkLabel: 'On-site',
          skills: ['Python', 'R', 'Machine Learning', 'Statistics'],
          matchPercentage: 85,
          isSaved: true,
          isApplied: false,
          companyLogoUrl: 'assets/images/dummy-company-logo.png'
        },
        {
          jobPostID: '3',
          title: 'ML Engineer',
          companyName: 'Google',
          postedDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
          salary: { min: 12000, max: 15000 },
          locationString: 'California, USA',
          modeOfWorkLabel: 'Hybrid',
          skills: ['TensorFlow', 'PyTorch', 'Python', 'MLOps'],
          matchPercentage: 75,
          isSaved: false,
          isApplied: true,
          companyLogoUrl: 'assets/images/dummy-company-logo.png'
        }
      ].map((job: any) => ({
        ...job,
        formattedPostedDate: moment(job.postedDate).fromNow(),
        formattedSalary: this.formatSalary(job.salary),
        locationString: job.locationString || 'Location not specified',
        modeOfWorkLabel: job.modeOfWorkLabel || 'Mode not specified',
        skillsPreview: job.skills ? job.skills.slice(0, 3) : [],
        hasMoreSkills: job.skills && job.skills.length > 3,
        moreSkillsCount: job.skills ? job.skills.length - 3 : 0,
        matchPercentage: job.matchPercentage || 0,
        isSaved: job.isSaved || false,
        isApplied: job.isApplied || false,
        companyLogoUrl: job.companyLogoUrl || this.getDefaultLogoUrl(job.companyName)
      }));
      
      this.loading = false;
    }, 1000);
  }

  formatSalary(salary: any): string {
    if (!salary) return 'Salary not specified';
    
    if (typeof salary === 'string') return salary;
    
    if (salary.min && salary.max) {
      return `$${salary.min.toLocaleString()}-${salary.max.toLocaleString()}`;
    }
    
    return 'Salary not specified';
  }

  getDefaultLogoUrl(companyName: string): string {
    // Return a placeholder or default logo URL
    return 'assets/images/dummy-company-logo.png';
  }

  viewJobDetails(jobId: string): void {
    // Navigate to job details page
    console.log('View job details for:', jobId);
  }

  saveJob(job: any): void {
    job.isSaved = !job.isSaved;
    // Call API to save/unsave job
    console.log('Save job:', job);
  }

  applyToJob(job: any): void {
    if (!job.isApplied) {
      job.isApplied = true;
      // Call API to apply to job
      console.log('Apply to job:', job);
    }
  }

  viewAllJobs(): void {
    // Navigate to all jobs page
    console.log('View all jobs');
  }
}