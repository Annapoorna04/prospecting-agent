# Coding Test Component - Complete Integration Guide

## Overview

This is a comprehensive coding test component that integrates Monaco Editor into your Angular application. It supports 20 programming languages, real-time code evaluation, automated testing, and score calculation with detailed feedback.

## Features

- ✅ Monaco Editor with syntax highlighting
- ✅ Support for 20 programming languages
- ✅ Language validation to prevent mismatched code
- ✅ Dynamic question generation
- ✅ Automated code evaluation with test cases
- ✅ Score calculation (0-100)
- ✅ Detailed feedback and test results
- ✅ Collapsible panels for better UX
- ✅ Responsive design
- ✅ Dark theme optimized for coding
- ✅ Loading states and error handling

## Installation

The component has been installed and configured. Here's what was done:

### 1. Dependencies Installed
```bash
npm install monaco-editor@^0.45.0 ngx-monaco-editor-v2@^17.0.1 --save --legacy-peer-deps
```

### 2. Angular.json Configuration
Monaco Editor assets have been added to the build configuration:
```json
{
  "glob": "**/*",
  "input": "node_modules/monaco-editor",
  "output": "/assets/monaco/"
}
```

### 3. Shared Module Updated
- `MonacoEditorModule` imported and configured
- `CodingTestComponent` declared and exported
- Both available throughout the application

### 4. API Service Methods Added
Four new methods added to `CompanyService`:
- `getcodingquestions()` - Fetch coding questions
- `evaluatecodingquestions()` - Evaluate submitted code
- `saveCodingQuestionResult()` - Save test results
- `getCodingTestResults()` - Retrieve previous results

## Usage

### Basic Usage in Any Component

#### 1. In your component's HTML:

```html
<!-- Add the coding test component -->
<hb-coding-test
  [(showCodingTestDialog)]="showCodingTest"
  (onSaveResult)="handleCodingTestResult($event)">
</hb-coding-test>

<!-- Button to trigger the coding test -->
<button (click)="openCodingTest()">
  Start Coding Challenge
</button>
```

#### 2. In your component's TypeScript:

```typescript
import { Component } from '@angular/core';

@Component({
  selector: 'your-component',
  templateUrl: './your-component.html'
})
export class YourComponent {
  showCodingTest: boolean = false;
  
  openCodingTest() {
    this.showCodingTest = true;
  }
  
  handleCodingTestResult(result: any) {
    console.log('Coding test completed!', result);
    // Result includes:
    // - challengeTitle
    // - difficulty
    // - language
    // - userCode
    // - score
    // - totalScore
    // - feedback
    // - testResults
    // - timestamp
    
    // Save to your backend or handle as needed
    this.saveCodingTestResult(result);
  }
  
  saveCodingTestResult(result: any) {
    // Save the result to your database
    // this.companyService.saveCodingQuestionResult(result).subscribe({
    //   next: (response) => {
    //     console.log('Result saved successfully');
    //   },
    //   error: (error) => {
    //     console.error('Error saving result:', error);
    //   }
    // });
  }
}
```

### Advanced Usage - Integration with Interview Flow

Example: Adding to the `view-interview.component`:

```typescript
// In view-interview.component.ts
export class ViewInterviewComponent {
  showCodingTest: boolean = false;
  currentInterviewId: number;
  
  // Open coding test for a specific interview
  startCodingChallenge(interviewId: number) {
    this.currentInterviewId = interviewId;
    this.showCodingTest = true;
  }
  
  // Handle the completed test
  handleCodingTestResult(result: any) {
    // Add interview-specific metadata
    const enrichedResult = {
      ...result,
      interviewScheduleID: this.currentInterviewId,
      candidateID: this.candidateDetails.candidateID,
      jobPostID: this.jobDetails.jobPostID,
      roundNumber: this.selectedStep + 1
    };
    
    // Save to backend
    this.companyService.saveCodingQuestionResult(enrichedResult).subscribe({
      next: (response) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Coding test result saved successfully'
        });
      },
      error: (error) => {
        console.error('Error saving result:', error);
      }
    });
  }
}
```

```html
<!-- In view-interview.component.html -->
<hb-coding-test
  [(showCodingTestDialog)]="showCodingTest"
  (onSaveResult)="handleCodingTestResult($event)">
</hb-coding-test>

<!-- Button in interview panel -->
<button 
  pButton 
  icon="pi pi-code" 
  label="Start Coding Challenge"
  (click)="startCodingChallenge(interviewId)">
</button>
```

## Component API

### Inputs

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `showCodingTestDialog` | boolean | false | Controls dialog visibility (two-way binding) |

### Outputs

| Event | Payload | Description |
|-------|---------|-------------|
| `showCodingTestDialogChange` | boolean | Emits when dialog visibility changes |
| `onSaveResult` | CodingTestResult | Emits when test is completed and evaluated |

### CodingTestResult Interface

```typescript
interface CodingTestResult {
  challengeTitle: string;
  difficulty: string;
  language: string;
  userCode: string;
  score: number;
  totalScore: number;
  feedback: string;
  testResults: TestResult[];
  timestamp: string;
}

interface TestResult {
  name: string;
  passed: boolean;
  message: string;
  input?: string;
  expected?: string;
  actual?: string;
}
```

## Supported Languages

The component supports 20 programming languages with syntax highlighting:

1. JavaScript
2. Python
3. Java
4. C
5. C++
6. C#
7. Go
8. Rust
9. TypeScript
10. Ruby
11. PHP
12. Swift
13. Kotlin
14. Scala
15. Perl
16. Haskell
17. R
18. Shell
19. Dart
20. Elixir

## Customization

### Change Difficulty Level

```typescript
// In coding-test.component.ts, modify the difficulty property
difficulty: string = 'Easy'; // 'Easy', 'Medium', or 'Hard'
```

### Customize Editor Options

```typescript
editorOptions = {
  theme: 'vs-dark',          // or 'vs-light'
  language: 'javascript',
  automaticLayout: true,
  minimap: { enabled: true }, // Show/hide minimap
  fontSize: 16,               // Change font size
  lineNumbers: 'on',          // Show line numbers
  readOnly: false,            // Make editor read-only
  wordWrap: 'on',            // Enable word wrap
};
```

### Customize Styles

The component uses SCSS variables. You can override them in your global styles:

```scss
// In your styles.scss
:root {
  --coding-test-primary: #4fc3f7;
  --coding-test-background: #1e1e1e;
  --coding-test-panel: #252526;
}
```

## API Integration

### Connect to Real Backend

Update the component to use your actual API:

1. Inject `CompanyService` in the constructor:

```typescript
constructor(
  private messageService: MessageService,
  private companyService: CompanyService
) {}
```

2. Uncomment the API calls in `generateAnotherQuestion()`:

```typescript
generateAnotherQuestion() {
  this.isGeneratingQuestion = true;
  
  this.companyService.getcodingquestions(
    this.difficulty, 1, this.selectedLanguage
  ).subscribe({
    next: (res: any) => {
      this.challengeText = res[0];
      this.setLanguageSnippet(this.selectedLanguage);
      this.evaluationResults = null;
      this.isGeneratingQuestion = false;
    },
    error: (err) => {
      console.error('Error fetching questions:', err);
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to generate question. Please try again.'
      });
      this.isGeneratingQuestion = false;
    }
  });
}
```

3. Uncomment the API calls in `submitSolution()`:

```typescript
submitSolution() {
  if (!this.validateCodeByKeywordScore(this.selectedLanguage, this.userCode)) {
    this.messageService.add({
      severity: 'error',
      summary: 'Invalid Code Language',
      detail: `Your code doesn't match the selected language: ${this.selectedLanguage.toUpperCase()}.`,
    });
    return;
  }
  
  this.isSubmittingSolution = true;
  
  const payload = {
    userCode: this.userCode,
    programmingLanguage: this.selectedLanguage,
    testCases: this.challengeText?.testCases || [],
    description: this.challengeText?.description || '',
    expectedOutput: this.challengeText?.expectedOutput || ''
  };
  
  this.companyService.evaluatecodingquestions(payload).subscribe({
    next: (res: any) => {
      this.evaluationResults = {
        score: res.score ?? 0,
        totalScore: res.totalScore ?? 100,
        feedback: res.feedback ?? '',
        testCases: res.testResults || []
      };
      this.isSubmittingSolution = false;
      this.saveResult();
    },
    error: (err) => {
      console.error('Error evaluating solution:', err);
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to evaluate solution. Please try again.'
      });
      this.isSubmittingSolution = false;
    }
  });
}
```

## Keyboard Shortcuts

The Monaco Editor supports standard keyboard shortcuts:

- `Ctrl/Cmd + F`: Find
- `Ctrl/Cmd + H`: Replace
- `Ctrl/Cmd + /`: Toggle comment
- `Ctrl/Cmd + D`: Select next occurrence
- `Alt + Up/Down`: Move line up/down
- `Shift + Alt + Up/Down`: Copy line up/down
- `Ctrl/Cmd + Shift + K`: Delete line

## Troubleshooting

### Monaco Editor Not Loading

If the editor doesn't appear:
1. Check that Monaco assets are properly configured in `angular.json`
2. Verify the path: `/assets/monaco/`
3. Check browser console for 404 errors
4. Rebuild the application: `npm run build`

### Styles Not Applying

1. Ensure SCSS file is properly imported in the component
2. Check for CSS conflicts with global styles
3. Verify PrimeNG styles are loaded

### Code Evaluation Not Working

1. Check API endpoint URLs in `company.service.ts`
2. Verify backend is running and accessible
3. Check network tab for API errors
4. Ensure CORS is properly configured

## Performance Optimization

### Lazy Loading

For better performance, consider lazy loading the component:

```typescript
// In your routing module
{
  path: 'coding-test',
  loadChildren: () => import('./coding-test/coding-test.module').then(m => m.CodingTestModule)
}
```

### Monaco Editor Size

The Monaco Editor bundle is large (~4MB). To optimize:
1. Use code splitting
2. Lazy load the component
3. Consider using a CDN for Monaco assets

## Browser Support

- Chrome: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support
- Edge: ✅ Full support
- IE11: ❌ Not supported

## Future Enhancements

Potential features to add:
- [ ] Code templates for each language
- [ ] Time limit for tests
- [ ] Code execution output preview
- [ ] Collaborative coding (multiple users)
- [ ] Code diff viewer
- [ ] Export results as PDF
- [ ] Integration with LeetCode/HackerRank APIs
- [ ] Video recording during test
- [ ] Plagiarism detection

## Support

For issues or questions:
1. Check this documentation
2. Review the component code
3. Check browser console for errors
4. Contact the development team

## License

This component is part of the HiperBrains application.

---

**Last Updated:** October 2025
**Version:** 1.0.0






