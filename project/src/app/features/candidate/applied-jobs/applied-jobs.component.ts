import { Component, Input } from '@angular/core';
import { SearchJobResponse } from '../candidate';

@Component({
    selector: 'hb-applied-jobs',
    templateUrl: './applied-jobs.component.html',
    styleUrl: './applied-jobs.component.scss'
})
export class AppliedJobsComponent {
    @Input() appliedJob!: SearchJobResponse;
    testData = JSON.parse(JSON.stringify({
        "success": true,
        "statusCode": 200,
        "data": {
            "searchJobDataList": [
                {
                    "companyName": "Skudan",
                    "jobPostID": 405,
                    "description": "<h3><strong style=\"color: rgb(230, 0, 0);\">Developer Responsibilities:</strong></h3><ol><li>Meeting with development managers to discuss the scope of software projects.</li><li>Analyzing existing programs for modification purposes.</li><li>Researching and designing new software systems, websites, programs, and applications.</li><li>Writing and implementing, clean, scalable code.</li><li>Troubleshooting and debugging code.</li><li>Verifying and deploying software systems.</li><li>Evaluating user feedback.</li><li>Recommending and executing program improvements.</li><li>Maintaining software code and security systems.</li><li>Creating technical documents and training staff.</li></ol><p><br></p><h3><strong style=\"color: rgb(0, 138, 0);\">Developer Requirements:</strong></h3><ul><li class=\"ql-indent-1\">Bachelor’s degree in computer science, computer engineering, or information technology.</li><li class=\"ql-indent-1\">Advanced knowledge of programming languages including JavaScript, HTML5, Java, C++, and PHP.</li><li class=\"ql-indent-1\">Knowledge of software systems and frameworks including AnglularJS, Git, GitHub, and .NET.</li><li class=\"ql-indent-1\">Experience with object-Relational Mapping (ORM) frameworks.</li><li class=\"ql-indent-1\">Familiarity with Agile development technologies.</li><li class=\"ql-indent-1\">Ability to learn new languages and technologies quickly.</li><li class=\"ql-indent-1\">Good communication skills.</li><li class=\"ql-indent-1\">Ability to work as part of a team or individually on a project.</li></ul><h3>Ability to work well under pressure.</h3>",
                    "payScalePeriod": 2,
                    "aboutCompany": "About Company 123 !!!!",
                    "title": "Job 9",
                    "minPay": 0.0,
                    "maxPay": 120.0,
                    "modeOfWork": "Contract to Hire",
                    "jobType": "Contract to Hire",
                    "location": [
                        "Banjar"
                    ],
                    "days": 6,
                    "isSaved": false,
                    "isApplied": false,
                    "compensation": 120.0,
                    "status": "",
                    "jobPostQualifications": [
                        "BSC"
                    ],
                    "jobPostSpecializations": [
                        "BA"
                    ],
                    "jobPostSkills": [
                        "C#",
                        "Java",
                        ".Net",
                        ".Net"
                    ],
                    "jobPostLocations": [
                        "Banjar"
                    ]
                },
                {
                    "companyName": "Skudan",
                    "jobPostID": 402,
                    "description": "<h3><strong style=\"color: rgb(230, 0, 0);\">Developer Responsibilities:</strong></h3><ol><li>Meeting with development managers to discuss the scope of software projects.</li><li>Analyzing existing programs for modification purposes.</li><li>Researching and designing new software systems, websites, programs, and applications.</li><li>Writing and implementing, clean, scalable code.</li><li>Troubleshooting and debugging code.</li><li>Verifying and deploying software systems.</li><li>Evaluating user feedback.</li><li>Recommending and executing program improvements.</li><li>Maintaining software code and security systems.</li><li>Creating technical documents and training staff.</li></ol><p><br></p><h3><strong style=\"color: rgb(0, 138, 0);\">Developer Requirements:</strong></h3><ul><li class=\"ql-indent-1\">Bachelor’s degree in computer science, computer engineering, or information technology.</li><li class=\"ql-indent-1\">Advanced knowledge of programming languages including JavaScript, HTML5, Java, C++, and PHP.</li><li class=\"ql-indent-1\">Knowledge of software systems and frameworks including AnglularJS, Git, GitHub, and .NET.</li><li class=\"ql-indent-1\">Experience with object-Relational Mapping (ORM) frameworks.</li><li class=\"ql-indent-1\">Familiarity with Agile development technologies.</li><li class=\"ql-indent-1\">Ability to learn new languages and technologies quickly.</li><li class=\"ql-indent-1\">Good communication skills.</li><li class=\"ql-indent-1\">Ability to work as part of a team or individually on a project.</li></ul><h3>Ability to work well under pressure.</h3>",
                    "payScalePeriod": 2,
                    "aboutCompany": "About Company 123 !!!!",
                    "title": "Job 9",
                    "minPay": 0.0,
                    "maxPay": 120.0,
                    "modeOfWork": "Contract to Hire",
                    "jobType": "Contract to Hire",
                    "location": [
                        "Asandh"
                    ],
                    "days": 6,
                    "isSaved": false,
                    "isApplied": false,
                    "compensation": 120.0,
                    "status": "",
                    "jobPostQualifications": [
                        "BSC"
                    ],
                    "jobPostSpecializations": [
                        "BA"
                    ],
                    "jobPostSkills": [
                        "C#",
                        "Java"
                    ],
                    "jobPostLocations": [
                        "Asandh"
                    ]
                },
                {
                    "companyName": "Skudan",
                    "jobPostID": 399,
                    "payScalePeriod": 2,
                    "aboutCompany": "About company",
                    "title": "Job 8",
                    "minPay": 0.0,
                    "maxPay": 1223.0,
                    "modeOfWork": "Contractor",
                    "jobType": "Contractor",
                    "location": [
                        "Adoni"
                    ],
                    "days": 6,
                    "isSaved": false,
                    "isApplied": false,
                    "compensation": 1223.0,
                    "status": "",
                    "jobPostQualifications": [
                        "BSC"
                    ],
                    "jobPostSpecializations": [
                        "BA"
                    ],
                    "jobPostSkills": [
                        "Java",
                        "Java"
                    ],
                    "jobPostLocations": [
                        "Adoni"
                    ]
                },
                {
                    "companyName": "CH Private Limited.",
                    "jobPostID": 370,
                    "description": "<p>yyyyyyyy</p>",
                    "payScalePeriod": 2,
                    "aboutCompany": "todo",
                    "title": "test",
                    "minPay": 0.0,
                    "maxPay": 80000.0,
                    "modeOfWork": "Contractor",
                    "jobType": "Contractor",
                    "location": [
                        "Bamboo Flat"
                    ],
                    "days": 10,
                    "isSaved": false,
                    "isApplied": false,
                    "compensation": 80000.0,
                    "status": "",
                    "jobPostQualifications": [],
                    "jobPostSpecializations": [],
                    "jobPostSkills": [
                        "Java",
                        "Java"
                    ],
                    "jobPostLocations": [
                        "Bamboo Flat"
                    ]
                },
                {
                    "companyName": "Skudan",
                    "jobPostID": 314,
                    "description": "<ul><li>Working with stakeholders to gather requirements and feedback on projects</li><li>Communicating project status to stakeholders and team members throughout the course of a project</li><li>Working with developers to ensure that requirements can be translated into functional prototypes or finished products</li><li>Conducting research to identify new technologies or industry trends that could impact the company’s offerings</li><li>Participating in regular meetings with stakeholders to update them on progress and address concerns</li><li>Working with designers and developers to create mockups of new features or design changes</li><li>Coordinating with marketing teams to identify potential customers for new products or services</li><li>Helping to define project objectives, goals, and deliverables with other team members such as project managers or marketing specialists</li><li>Managing change requests from customers or external factors such as new regulations or technology advances</li></ul>",
                    "payScalePeriod": 4,
                    "title": "Product Owner",
                    "minPay": 0.0,
                    "maxPay": 250000.0,
                    "modeOfWork": "Full Time",
                    "jobType": "Full Time",
                    "location": [
                        "Abhayapuri"
                    ],
                    "days": 12,
                    "isSaved": false,
                    "isApplied": false,
                    "compensation": 250000.0,
                    "status": "",
                    "jobPostQualifications": [
                        "BSC",
                        "BSC"
                    ],
                    "jobPostSpecializations": [
                        "BA",
                        "BA"
                    ],
                    "jobPostSkills": [
                        "Java",
                        "Java"
                    ],
                    "jobPostLocations": [
                        "Abhayapuri"
                    ]
                },
                {
                    "companyName": "Scadea",
                    "jobPostID": 311,
                    "description": "<p>test job description </p>",
                    "payScalePeriod": 5,
                    "aboutCompany": "We at Scadea Solutions Inc is a leading provider of innovative solutions and services centered on Salesforce, Big Data, AI, RPA, and ML, with a promise of agility, reactivity, and stability using the most appropriate and latest technique.",
                    "title": "Test Job Title",
                    "minPay": 0.0,
                    "maxPay": 15000000.0,
                    "modeOfWork": "Contractor",
                    "jobType": "Contractor",
                    "location": [
                        "Addanki"
                    ],
                    "days": 13,
                    "isSaved": false,
                    "isApplied": false,
                    "compensation": 15000000.0,
                    "status": "",
                    "jobPostQualifications": [
                        "BSC"
                    ],
                    "jobPostSpecializations": [
                        "BA"
                    ],
                    "jobPostSkills": [
                        "Java",
                        "Javascript",
                        "HTML",
                        "C#"
                    ],
                    "jobPostLocations": [
                        "Addanki"
                    ]
                },
                {
                    "companyName": "Scadea",
                    "jobPostID": 311,
                    "description": "<p>test job description </p>",
                    "payScalePeriod": 5,
                    "aboutCompany": "We at Scadea Solutions Inc is a leading provider of innovative solutions and services centered on Salesforce, Big Data, AI, RPA, and ML, with a promise of agility, reactivity, and stability using the most appropriate and latest technique.",
                    "title": "Test Job Title",
                    "minPay": 0.0,
                    "maxPay": 15000000.0,
                    "modeOfWork": "Contractor",
                    "jobType": "Contractor",
                    "location": [
                        "Bhavani"
                    ],
                    "days": 13,
                    "isSaved": false,
                    "isApplied": false,
                    "compensation": 15000000.0,
                    "status": "",
                    "jobPostQualifications": [
                        "BSC"
                    ],
                    "jobPostSpecializations": [
                        "BA"
                    ],
                    "jobPostSkills": [
                        "Java",
                        "Javascript",
                        "HTML",
                        "C#"
                    ],
                    "jobPostLocations": [
                        "Bhavani"
                    ]
                }
            ],
            "totalApplied": 0,
            "totalSaved": 0
        },
        "message": "Candidate Search Posted Jobs response data"
    }
    ))
    applyJob() {
        console.log('Job Applied');
    }
    saveJob() {
        console.log('Job Saved');
    }

    today = new Date();
}
