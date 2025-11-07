# Coding Test Component - Quick Integration Guide

## ✅ What Has Been Done

### 1. Dependencies Installed ✅
- `monaco-editor@^0.45.0`
- `ngx-monaco-editor-v2@^17.0.1`

### 2. Angular Configuration Updated ✅
- `angular.json` - Monaco Editor assets configured
- Build system ready to serve Monaco from `/assets/monaco/`

### 3. Component Created ✅
Location: `project/src/app/shared/components/coding-test/`

Files:
- ✅ `coding-test.component.ts` - Full TypeScript implementation
- ✅ `coding-test.component.html` - Complete HTML template
- ✅ `coding-test.component.scss` - Comprehensive styles
- ✅ `README.md` - Detailed documentation

### 4. Shared Module Updated ✅
- `MonacoEditorModule` imported and configured
- `CodingTestComponent` declared and exported
- Available throughout the application

### 5. API Service Methods Added ✅
Location: `project/src/app/features/company/services/company.service.ts`

New methods:
```typescript
- getcodingquestions(difficulty, numberOfQuestions, programmingLanguage?, jobDescription?)
- evaluatecodingquestions(payload)
- saveCodingQuestionResult(payload)
- getCodingTestResults(interviewScheduleID)
```

---

## 🚀 How to Use

### Quick Start (3 Steps)

#### Step 1: Add to Your Component HTML
```html
<hb-coding-test
  [(showCodingTestDialog)]="showCodingTest"
  (onSaveResult)="handleCodingTestResult($event)">
</hb-coding-test>

<button pButton label="Start Coding Test" (click)="showCodingTest = true"></button>
```

#### Step 2: Add to Your Component TypeScript
```typescript
export class YourComponent {
  showCodingTest: boolean = false;
  
  handleCodingTestResult(result: any) {
    console.log('Test completed:', result);
    // result contains: score, feedback, testResults, code, etc.
  }
}
```

#### Step 3: Done! 🎉
The component is now integrated and ready to use.

---

## 📝 Example: Add to Interview Page

### In `view-interview.component.html`:

```html
<!-- Add this anywhere in your template -->
<hb-coding-test
  [(showCodingTestDialog)]="CodingTestPopup"
  (onSaveResult)="handleCodingTestResult($event)">
</hb-coding-test>

<!-- Add a button to trigger it -->
<button 
  pButton 
  icon="pi pi-code" 
  label="Take Coding Test"
  class="p-button-success"
  (click)="openCodingTest()">
</button>
```

### In `view-interview.component.ts`:

```typescript
// Add this method
openCodingTest() {
  this.CodingTestPopup = true;
}

// Add this method to handle results
handleCodingTestResult(result: any) {
  console.log('Coding test result:', result);
  
  // Optionally save to backend
  this.companyService.saveCodingQuestionResult({
    ...result,
    interviewScheduleID: this.interviewId,
    candidateID: this.candidateID,
    jobPostID: this.jobPostID
  }).subscribe({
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
```

---

## 🔧 Connecting to Real Backend APIs

### Currently Using Mock Data

The component currently uses mock data for testing. To connect to real APIs:

#### 1. Open: `project/src/app/shared/components/coding-test/coding-test.component.ts`

#### 2. Inject CompanyService:
```typescript
constructor(
  private messageService: MessageService,
  private companyService: CompanyService  // Add this
) {}
```

#### 3. In `generateAnotherQuestion()` method:

**Uncomment this block:**
```typescript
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
```

**And comment out/remove the mock setTimeout block.**

#### 4. In `submitSolution()` method:

**Uncomment this block:**
```typescript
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
```

**And comment out/remove the mock setTimeout block.**

---

## 🎨 Features Included

✅ **20 Programming Languages**
- JavaScript, Python, Java, C, C++, C#, Go, Rust, TypeScript, Ruby, PHP, Swift, Kotlin, Scala, Perl, Haskell, R, Shell, Dart, Elixir

✅ **Monaco Editor**
- Professional code editor (same as VS Code)
- Syntax highlighting
- Auto-completion
- Code formatting

✅ **Automated Testing**
- Multiple test cases
- Pass/fail indicators
- Detailed error messages

✅ **Score Calculation**
- 0-100 point scale
- Visual score display
- Color-coded results

✅ **Language Validation**
- Prevents submitting wrong language
- Keyword-based validation

✅ **Responsive Design**
- Works on desktop and tablet
- Collapsible panels
- Full-screen support

✅ **Dark Theme**
- Optimized for coding
- Easy on the eyes

---

## 📊 Result Object Structure

When a test is completed, the `onSaveResult` event emits:

```typescript
{
  challengeTitle: "Two Sum",
  difficulty: "Medium",
  language: "javascript",
  userCode: "function twoSum(nums, target) { ... }",
  score: 85,
  totalScore: 100,
  feedback: "Your solution passed most test cases...",
  testResults: [
    {
      name: "Test Case 1",
      passed: true,
      message: "Output matches expected result",
      input: "[2, 7, 11, 15], target = 9",
      expected: "[0, 1]",
      actual: "[0, 1]"
    },
    // ... more test results
  ],
  timestamp: "2025-10-27T10:30:00.000Z"
}
```

---

## 🐛 Testing the Component

### 1. Start your development server:
```bash
cd project
npm start
```

### 2. Navigate to a page where you added the component

### 3. Click the "Start Coding Test" button

### 4. You should see:
- ✅ Dialog opens in full screen
- ✅ Question displayed on the left
- ✅ Monaco Editor on the right
- ✅ Language dropdown working
- ✅ Code snippets loading
- ✅ Submit button enabled

### 5. Test the workflow:
1. Select a language
2. Write or modify the code
3. Click "Submit Solution"
4. See evaluation results

---

## 🔍 Troubleshooting

### Monaco Editor not showing?
**Solution:** Rebuild the project
```bash
npm run build
# or
npm start
```

### Component not found error?
**Solution:** The component is in SharedModule, ensure your module imports SharedModule:
```typescript
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  imports: [SharedModule]
})
```

### Styles not loading?
**Solution:** Clear cache and rebuild:
```bash
# Stop the server
# Clear cache
# Restart
npm start
```

---

## 📦 Files Modified/Created

### Created:
1. ✅ `project/src/app/shared/components/coding-test/coding-test.component.ts`
2. ✅ `project/src/app/shared/components/coding-test/coding-test.component.html`
3. ✅ `project/src/app/shared/components/coding-test/coding-test.component.scss`
4. ✅ `project/src/app/shared/components/coding-test/README.md`
5. ✅ `project/CODING_TEST_INTEGRATION_GUIDE.md` (this file)

### Modified:
1. ✅ `project/package.json` - Added Monaco Editor dependencies
2. ✅ `project/angular.json` - Added Monaco Editor assets
3. ✅ `project/src/app/shared/shared.module.ts` - Imported and exported component
4. ✅ `project/src/app/features/company/services/company.service.ts` - Added API methods

---

## 🎯 Next Steps

1. **Test the component** in development mode
2. **Connect to real APIs** (uncomment API calls in component)
3. **Integrate into interview flow** (add to view-interview component)
4. **Customize** as needed (difficulty, styles, features)
5. **Deploy** and test in production

---

## 💡 Tips

- The component works **standalone** - no other modifications needed
- It's fully **responsive** and works on all screen sizes
- **Mock data** is included for testing without backend
- **Language validation** prevents common errors
- **Dark theme** is optimized for coding comfort

---

## 📞 Need Help?

1. Check the detailed `README.md` in the component folder
2. Review the component code - it's well-commented
3. Test with mock data first
4. Check browser console for errors
5. Verify all dependencies are installed

---

**Status:** ✅ Ready to Use
**Version:** 1.0.0
**Last Updated:** October 27, 2025

🎉 **Your coding test component is ready!** 🎉




