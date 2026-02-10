import { Component, ViewChild, ElementRef, Output, EventEmitter, Input, OnInit, OnDestroy } from '@angular/core';
import { MessageService } from 'primeng/api';
import { VideoConversionService } from '../../services/video-conversion.service';

interface CodingTestRecordingAttachment {
  file: File;
  fileName: string;
  mimeType: string;
  size: number;
  converted: boolean;
  originalMimeType: string;
}

/** Challenge shape from API: language and sample code come from the server */
export interface CodingChallengeFromApi {
  title: string;
  description: string;
  expectedOutput?: string;
  tags?: string[];
  platform?: string;
  paradigm?: string;
  languageOrModel?: string;
  sampleCode?: string;
  testCases?: { input: string | object; expectedOutput?: string | object; explanation?: string }[];
}

@Component({
  selector: 'hb-coding-test',
  templateUrl: './coding-test.component.html',
  styleUrls: ['./coding-test.component.scss']
})
export class CodingTestComponent implements OnInit, OnDestroy {
  
  // Dialog Control
  @Input() showCodingTestDialog: boolean = false;
  @Input() recordingData: Blob | Blob[] | null = null;
  @Input() recordingFileName?: string;
  @Input() enableVideoConversion: boolean = true;
  @Output() showCodingTestDialogChange = new EventEmitter<boolean>();
  @Output() onSaveResult = new EventEmitter<any>();
  @Output() recordingReady = new EventEmitter<CodingTestRecordingAttachment>();
  
  isFullScreen: boolean = true;
  
  // Code Editor
  selectedLanguage: string = 'javascript';
  userCode: string = '';
  editorOptions = {
    theme: 'vs-dark',
    language: 'javascript',
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 14,
    lineNumbers: 'on',
    roundedSelection: false,
    readOnly: false,
    cursorStyle: 'line'
  };
  editorInstance: any;
  
  // Question Management
  challengeText: CodingChallengeFromApi | null = null;
  difficulty: string = 'Medium';
  isGeneratingQuestion: boolean = false;
  isSubmittingSolution: boolean = false;
  
  // Panel Controls
  isLeftPanelVisible: boolean = true;
  isQuestionPanelVisible: boolean = true;
  
  // Evaluation Results
  evaluationResults: any;
  
  // Supported Languages
  languages: any[] = [
    { label: 'JavaScript', value: 'javascript' },
    { label: 'Python', value: 'python' },
    { label: 'Java', value: 'java' },
    { label: 'C', value: 'c' },
    { label: 'C++', value: 'cpp' },
    { label: 'C#', value: 'csharp' },
    { label: 'Go', value: 'go' },
    { label: 'Rust', value: 'rust' },
    { label: 'TypeScript', value: 'typescript' },
    { label: 'Ruby', value: 'ruby' },
    { label: 'PHP', value: 'php' },
    { label: 'Swift', value: 'swift' },
    { label: 'Kotlin', value: 'kotlin' },
    { label: 'Scala', value: 'scala' },
    { label: 'Perl', value: 'perl' },
    { label: 'Haskell', value: 'haskell' },
    { label: 'R', value: 'r' },
    { label: 'Shell', value: 'shell' },
    { label: 'Dart', value: 'dart' },
    { label: 'Elixir', value: 'elixir' }
  ];
  
  // Language Snippets
  languageSnippets: any = {
    javascript: `// JavaScript Example
function greet(name) {
  console.log('Hello, ' + name);
}
greet('World');`,
    
    python: `# Python Example
def greet(name):
    print('Hello, ' + name)
greet('World')`,
    
    java: `// Java Example
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World");
    }
}`,
    
    c: `// C Example
#include <stdio.h>
int main() {
    printf("Hello, World\\n");
    return 0;
}`,
    
    cpp: `// C++ Example
#include <iostream>
int main() {
    std::cout << "Hello, World" << std::endl;
    return 0;
}`,
    
    csharp: `// C# Example
using System;
class Program {
    static void Main() {
        Console.WriteLine("Hello, World");
    }
}`,
    
    go: `// Go Example
package main
import "fmt"
func main() {
    fmt.Println("Hello, World")
}`,
    
    rust: `// Rust Example
fn main() {
    println!("Hello, World");
}`,
    
    typescript: `// TypeScript Example
function greet(name: string): void {
  console.log(\`Hello, \${name}\`);
}
greet('World');`,
    
    ruby: `# Ruby Example
def greet(name)
  puts "Hello, #{name}"
end
greet('World')`,
    
    php: `// PHP Example
<?php
function greet($name) {
    echo "Hello, " . $name;
}
greet("World");`,
    
    swift: `// Swift Example
func greet(name: String) {
    print("Hello, \\(name)")
}
greet(name: "World")`,
    
    kotlin: `// Kotlin Example
fun main() {
    println("Hello, World")
}`,
    
    scala: `// Scala Example
object HelloWorld {
    def main(args: Array[String]): Unit = {
        println("Hello, World")
    }
}`,
    
    perl: `# Perl Example
sub greet {
    my $name = shift;
    print "Hello, $name\\n";
}
greet("World");`,
    
    haskell: `-- Haskell Example
main :: IO ()
main = putStrLn "Hello, World"`,
    
    r: `# R Example
greet <- function(name) {
  cat("Hello,", name, "\\n")
}
greet("World")`,
    
    shell: `# Shell Example
echo "Hello, World"`,
    
    dart: `// Dart Example
void main() {
  print('Hello, World');
}`,
    
    elixir: `# Elixir Example
defmodule Hello do
  def greet(name) do
    IO.puts("Hello, #{name}")
  end
end
Hello.greet("World")`
  };
  
  constructor(
    private messageService: MessageService,
    private videoConversionService: VideoConversionService,
    // Inject your service here for API calls
    // private companyService: CompanyService
  ) {}
  
  ngOnInit(): void {
    this.videoConversionService.preInitializeFFmpeg().catch(() => {
      // Ignore preload errors, conversion will fallback if needed
    });
  }
  
  ngOnDestroy(): void {
    this.videoConversionService.cleanup().catch(() => {
      // Ignore cleanup errors
    });
  }
  
  // Dialog Methods
  openCodingTestDialog() {
    this.generateAnotherQuestion();
    this.showCodingTestDialog = true;
    this.showCodingTestDialogChange.emit(true);
  }
  
  closeCodingTestDialog() {
    this.showCodingTestDialog = false;
    this.showCodingTestDialogChange.emit(false);
    this.evaluationResults = null;
    this.userCode = '';
  }
  
  onDialogShow() {
    setTimeout(() => {
      this.editorInstance?.layout();
    }, 100);
  }
  
  // Question Generation
  generateAnotherQuestion() {
    this.isGeneratingQuestion = true;
    
    // Replace with your API call – language and sample code come from the API (languageOrModel, sampleCode)
    // this.companyService.getcodingquestions(this.difficulty, 1).subscribe({
    //   next: (res: CodingChallengeFromApi | CodingChallengeFromApi[]) => {
    //     const challenge = Array.isArray(res) ? res[0] : res;
    //     this.challengeText = challenge;
    //     this.applyLanguageAndSampleFromChallenge();
    //     this.evaluationResults = null;
    //     this.isGeneratingQuestion = false;
    //   },
    //   error: (err) => {
    //     console.error('Error fetching questions:', err);
    //     this.messageService.add({
    //       severity: 'error',
    //       summary: 'Error',
    //       detail: 'Failed to generate question. Please try again.'
    //     });
    //     this.isGeneratingQuestion = false;
    //   }
    // });

    // Mock data for testing – matches API shape with languageOrModel and sampleCode
    setTimeout(() => {
      this.challengeText = {
        title: "Two Sum",
        description: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.",
        expectedOutput: "Indices of the two numbers that add up to target.",
        tags: ["Array", "Hash Table"],
        platform: "Web",
        paradigm: "Full-code",
        languageOrModel: "javascript",
        sampleCode: `// JavaScript Example\nfunction greet(name) {\n  console.log('Hello, ' + name);\n}\ngreet('World');`,
        testCases: [
          { input: "[2, 7, 11, 15], target = 9", expectedOutput: "[0, 1]", explanation: "Because nums[0] + nums[1] == 9, we return [0, 1]." },
          { input: "[3, 2, 4], target = 6", expectedOutput: "[1, 2]", explanation: "Because nums[1] + nums[2] == 6, we return [1, 2]." },
          { input: "[3, 3], target = 6", expectedOutput: "[0, 1]", explanation: "Because nums[0] + nums[1] == 6, we return [0, 1]." }
        ]
      };
      this.applyLanguageAndSampleFromChallenge();
      this.evaluationResults = null;
      this.isGeneratingQuestion = false;
    }, 1000);
  }
  
  // Code Submission and Evaluation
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
      userCode: String(this.userCode ?? ''),
      programmingLanguage: this.selectedLanguage,
      testCases: this.getTestCasesForApi(),
      description: this.challengeText?.description || '',
      expectedOutput: this.challengeText?.expectedOutput || ''
    };

    // Replace with your API call
    // this.companyService.evaluatecodingquestions(payload).subscribe({
    //   next: (res: any) => {
    //     this.evaluationResults = {
    //       score: res.score ?? 0,
    //       totalScore: res.totalScore ?? 100,
    //       feedback: res.feedback ?? '',
    //       testCases: res.testResults || []
    //     };
    //     this.isSubmittingSolution = false;
    //     
    //     // Save the result
    //     this.saveResult();
    //   },
    //   error: (err) => {
    //     console.error('Error evaluating solution:', err);
    //     this.messageService.add({
    //       severity: 'error',
    //       summary: 'Error',
    //       detail: 'Failed to evaluate solution. Please try again.'
    //     });
    //     this.isSubmittingSolution = false;
    //   }
    // });
    
    // Mock evaluation results
    setTimeout(() => {
      this.evaluationResults = {
        score: 85,
        totalScore: 100,
        feedback: 'Your solution passed most test cases. Consider edge cases for better results. The algorithm has good time complexity, but there is room for optimization in space complexity.',
        testCases: [
          {
            name: 'Test Case 1',
            passed: true,
            message: 'Output matches expected result',
            input: '[2, 7, 11, 15], target = 9',
            expected: '[0, 1]',
            actual: '[0, 1]'
          },
          {
            name: 'Test Case 2',
            passed: true,
            message: 'Output matches expected result',
            input: '[3, 2, 4], target = 6',
            expected: '[1, 2]',
            actual: '[1, 2]'
          },
          {
            name: 'Edge Case 1',
            passed: false,
            message: 'Expected [0, 1] but got [1, 2]',
            input: '[3, 3], target = 6',
            expected: '[0, 1]',
            actual: '[1, 2]'
          }
        ]
      };
      this.isSubmittingSolution = false;
      
      // Save the result
      this.saveResult();
    }, 2000);
  }
  
  // Save coding test result
  saveResult() {
    this.prepareRecordingAttachment()
      .then((recordingAttachment) => {
        this.emitResult(recordingAttachment);
      })
      .catch(() => {
        this.emitResult();
      });
  }
  
  private emitResult(recordingAttachment?: CodingTestRecordingAttachment | null) {
    const resultData = this.buildResultPayload(recordingAttachment);
    
    this.onSaveResult.emit(resultData);
    
    if (recordingAttachment) {
      this.recordingReady.emit(recordingAttachment);
    }
    
    // Optionally save to backend
    // this.companyService.saveCodingQuestionResult(resultData).subscribe({
    //   next: () => {
    //   },
    //   error: (err) => {
    //   }
    // });
  }
  
  private buildResultPayload(recordingAttachment?: CodingTestRecordingAttachment | null) {
    const payload: any = {
      challengeTitle: this.challengeText?.title,
      difficulty: this.difficulty,
      language: this.selectedLanguage,
      userCode: String(this.userCode ?? ''),
      score: this.evaluationResults?.score,
      totalScore: this.evaluationResults?.totalScore,
      feedback: this.evaluationResults?.feedback,
      testResults: this.evaluationResults?.testCases,
      timestamp: new Date().toISOString()
    };
    
    if (recordingAttachment) {
      payload.recordingAttachment = {
        file: recordingAttachment.file,
        fileName: recordingAttachment.fileName,
        mimeType: recordingAttachment.mimeType,
        size: recordingAttachment.size,
        converted: recordingAttachment.converted,
        originalMimeType: recordingAttachment.originalMimeType
      };
    }
    
    return payload;
  }
  
  private async prepareRecordingAttachment(): Promise<CodingTestRecordingAttachment | null> {
    const sourceBlob = this.getRecordingSourceBlob();
    if (!sourceBlob) {
      return null;
    }
    
    const originalMimeType = this.normalizeMimeType(sourceBlob.type);
    let finalBlob = sourceBlob;
    let finalMimeType = originalMimeType;
    let converted = false;
    
    if (this.enableVideoConversion) {
      try {
        if (this.videoConversionService.isReadyForConversion()) {
          const conversionPromise = this.videoConversionService.convertWebMToMP4(sourceBlob);
          const timeoutPromise = new Promise<Blob>((_, reject) =>
            setTimeout(() => reject(new Error('Conversion timeout')), 30000)
          );
          finalBlob = await Promise.race([conversionPromise, timeoutPromise]);
          finalMimeType = 'video/mp4';
          converted = true;
        }
      } catch (conversionError) {
        finalBlob = sourceBlob;
        finalMimeType = originalMimeType;
        converted = false;
      }
    }
    
    const extension = this.resolveExtension(finalMimeType);
    const fileName = this.composeRecordingFileName(extension);
    const file = new File([finalBlob], fileName, { type: finalMimeType });
    
    return {
      file,
      fileName,
      mimeType: finalMimeType,
      size: file.size,
      converted,
      originalMimeType
    };
  }
  
  private getRecordingSourceBlob(): Blob | null {
    if (!this.recordingData) {
      return null;
    }
    
    if (Array.isArray(this.recordingData)) {
      const validChunks = (this.recordingData as Blob[]).filter((chunk) => !!chunk);
      if (!validChunks.length) {
        return null;
      }
      const referenceChunk = validChunks.find((chunk) => !!chunk.type && chunk.type.trim().length > 0);
      const combinedType = this.normalizeMimeType(referenceChunk?.type);
      return new Blob(validChunks, { type: combinedType });
    }
    
    return this.recordingData;
  }
  
  private normalizeMimeType(mimeType?: string): string {
    if (!mimeType || mimeType.trim().length === 0) {
      return 'video/webm';
    }
    return mimeType;
  }
  
  private resolveExtension(mimeType: string): string {
    if (!mimeType) {
      return 'webm';
    }
    const lower = mimeType.toLowerCase();
    if (lower.includes('mp4')) {
      return 'mp4';
    }
    if (lower.includes('webm')) {
      return 'webm';
    }
    const slashIndex = lower.indexOf('/');
    if (slashIndex > -1) {
      return lower.substring(slashIndex + 1);
    }
    return 'webm';
  }
  
  private composeRecordingFileName(extension: string): string {
    const baseName = this.recordingFileName && this.recordingFileName.trim().length
      ? this.recordingFileName.trim()
      : `coding-test-recording-${new Date().toISOString()}`;
    
    const sanitizedBase = baseName.replace(/[^a-zA-Z0-9-_]+/g, '_');
    const sanitizedExtension = extension.toLowerCase();
    if (sanitizedBase.toLowerCase().endsWith(`.${sanitizedExtension}`)) {
      return sanitizedBase;
    }
    return `${sanitizedBase}.${sanitizedExtension}`;
  }
  
  // Language Validation
  validateCodeByKeywordScore(language: string, code: string): boolean {
    const keywordMap: Record<string, string[]> = {
      javascript: ['function', 'console.log', 'let', 'var', 'const'],
      python: ['def', 'print', 'import'],
      java: ['class', 'public', 'static', 'void', 'System.out.println'],
      c: ['#include', 'printf', 'int main'],
      cpp: ['#include', 'std::cout', 'int main'],
      csharp: ['using', 'System', 'Console.WriteLine', 'class'],
      go: ['package', 'fmt.Println', 'func main'],
      rust: ['fn main', 'println!'],
      typescript: ['function', 'console.log', 'let', 'string'],
      ruby: ['def', 'puts', 'end'],
      php: ['<?php', 'echo', 'function'],
      swift: ['func', 'print', 'let'],
      kotlin: ['fun', 'println', 'val'],
      scala: ['object', 'def', 'println'],
      perl: ['sub', 'print', 'my'],
      haskell: ['main', 'putStrLn'],
      r: ['function', 'cat'],
      shell: ['echo', 'bash'],
      dart: ['void main', 'print'],
      elixir: ['defmodule', 'IO.puts', 'def']
    };
    
    const requestedLang = language.toLowerCase();
    const keywords = keywordMap[requestedLang];
    if (!keywords) return true;
    
    const normalizedCode = code.toLowerCase().replace(/[^a-z0-9. ]+/g, ' ');
    const matchCount = keywords.filter(k => normalizedCode.includes(k.toLowerCase())).length;
    
    return matchCount >= 2;
  }
  
  // Language Selection
  onLanguageChange(event: any) {
    const lang = this.getLanguageFromEvent(event);
    this.selectedLanguage = lang;
    this.setLanguageSnippet(lang);
    this.editorOptions = {
      ...this.editorOptions,
      language: this.getMonacoLanguage(lang)
    };
    // Defer so Monaco applies new options first; then set snippet (avoids wrong model / timing)
    setTimeout(() => {
      if (this.editorInstance?.getModel()) {
        this.editorInstance.getModel().setValue(this.userCode);
      }
    }, 0);
  }

  /** Normalize language from dropdown event (PrimeNG can pass value or object; sometimes null). */
  private getLanguageFromEvent(event: any): string {
    const raw = event?.value != null ? event.value : this.selectedLanguage;
    const value = typeof raw === 'string' ? raw : (raw?.value != null ? raw.value : this.selectedLanguage);
    return (value && typeof value === 'string') ? value.toLowerCase().trim() : (this.selectedLanguage || 'javascript');
  }
  
  getMonacoLanguage(language: string): string {
    const languageMap: Record<string, string> = {
      'javascript': 'javascript',
      'python': 'python',
      'java': 'java',
      'c': 'c',
      'cpp': 'cpp',
      'csharp': 'csharp',
      'go': 'go',
      'rust': 'rust',
      'typescript': 'typescript',
      'ruby': 'ruby',
      'php': 'php',
      'swift': 'swift',
      'kotlin': 'kotlin',
      'scala': 'scala',
      'perl': 'perl',
      'haskell': 'haskell',
      'r': 'r',
      'shell': 'shell',
      'dart': 'dart',
      'elixir': 'elixir'
    };
    return languageMap[language] ?? 'plaintext';
  }
  
  setLanguageSnippet(language: string) {
    const key = (language && typeof language === 'string') ? language.toLowerCase().trim() : '';
    this.userCode = this.languageSnippets[key] ?? this.languageSnippets['javascript'] ?? '';
  }

  /**
   * Applies language and sample code from the API challenge.
   * Call this after setting challengeText from the API so editor uses languageOrModel and sampleCode.
   */
  applyLanguageAndSampleFromChallenge() {
    if (!this.challengeText) return;
    const c = this.challengeText;
    if (c.languageOrModel != null && c.languageOrModel !== '') {
      const normalized = this.normalizeApiLanguage(c.languageOrModel);
      this.selectedLanguage = normalized;
      this.ensureLanguageInDropdown(normalized, c.languageOrModel);
      this.editorOptions = {
        ...this.editorOptions,
        language: this.getMonacoLanguage(this.selectedLanguage)
      };
    }
    if (c.sampleCode != null && c.sampleCode !== '') {
      this.userCode = c.sampleCode;
    } else if (c.languageOrModel != null && c.languageOrModel !== '') {
      this.userCode = this.languageSnippets[this.selectedLanguage] || '';
    }
  }

  /** Ensures the given value exists in the language dropdown (e.g. when API sends a new or custom language). */
  private ensureLanguageInDropdown(value: string, displayLabel?: string) {
    const exists = this.languages.some((l: { value: string }) => l.value === value);
    if (!exists && value) {
      this.languages = [...this.languages, { label: displayLabel || value, value }];
    }
  }

  /**
   * Maps API language/model string to our dropdown value (e.g. "JavaScript" -> "javascript", "C++" -> "cpp").
   */
  normalizeApiLanguage(apiLang: string): string {
    if (!apiLang || typeof apiLang !== 'string') return this.selectedLanguage;
    const normalized = apiLang.trim().toLowerCase();
    const mapping: Record<string, string> = {
      javascript: 'javascript',
      js: 'javascript',
      python: 'python',
      py: 'python',
      java: 'java',
      c: 'c',
      'c++': 'cpp',
      cpp: 'cpp',
      'c#': 'csharp',
      csharp: 'csharp',
      cs: 'csharp',
      go: 'go',
      golang: 'go',
      rust: 'rust',
      typescript: 'typescript',
      ts: 'typescript',
      ruby: 'ruby',
      rb: 'ruby',
      php: 'php',
      swift: 'swift',
      kotlin: 'kotlin',
      scala: 'scala',
      perl: 'perl',
      pl: 'perl',
      haskell: 'haskell',
      hs: 'haskell',
      r: 'r',
      shell: 'shell',
      bash: 'shell',
      sh: 'shell',
      dart: 'dart',
      elixir: 'elixir',
      ex: 'elixir',
      'configuration/model-driven': 'plaintext',
      'configuration': 'plaintext',
      'model-driven': 'plaintext'
    };
    return mapping[normalized] ?? normalized;
  }

  /** For display: API testCase.input can be a string or an object. */
  getTestCaseInputDisplay(testCase: { input?: string | object; expectedOutput?: string | object }): string {
    if (testCase?.input == null) return '';
    if (typeof testCase.input === 'string') return testCase.input;
    try {
      return JSON.stringify(testCase.input, null, 2);
    } catch {
      return String(testCase.input);
    }
  }

  /** For display: API testCase.expectedOutput can be a string or an object. */
  getTestCaseExpectedOutputDisplay(testCase: { expectedOutput?: string | object }): string {
    if (testCase?.expectedOutput == null) return '';
    if (typeof testCase.expectedOutput === 'string') return testCase.expectedOutput;
    try {
      return JSON.stringify(testCase.expectedOutput, null, 2);
    } catch {
      return String(testCase.expectedOutput);
    }
  }

  /** Returns testCases with input stringified for API (backend expects input as string, not object). */
  private getTestCasesForApi(): { input: string; expectedOutput: string; explanation?: string }[] {
    const cases = this.challengeText?.testCases || [];
    return cases.map((tc: { input?: string | object; expectedOutput?: string | object; explanation?: string }) => ({
      input: typeof tc.input === 'object' && tc.input !== null
        ? JSON.stringify(tc.input)
        : (tc.input != null ? String(tc.input) : ''),
      expectedOutput: typeof tc.expectedOutput === 'object' && tc.expectedOutput !== null
        ? JSON.stringify(tc.expectedOutput)
        : (tc.expectedOutput != null ? String(tc.expectedOutput) : ''),
      ...(tc.explanation != null && { explanation: typeof tc.explanation === 'string' ? tc.explanation : String(tc.explanation) })
    }));
  }

  // Editor Methods
  onEditorInit(editor: any) {
    this.editorInstance = editor;
    editor.updateOptions({ 
      automaticLayout: true,
      scrollBeyondLastLine: false
    });
  }
  
  // Panel Controls
  toggleLeftPanel() {
    this.isLeftPanelVisible = !this.isLeftPanelVisible;
    setTimeout(() => {
      this.editorInstance?.layout();
    }, 300);
  }
  
  toggleQuestionPanel() {
    this.isQuestionPanelVisible = !this.isQuestionPanelVisible;
  }
  
  // Score Classification
  getScoreClass(): string {
    if (!this.evaluationResults || !this.evaluationResults.score || !this.evaluationResults.totalScore) {
      return 'score-default';
    }
    
    const percentage = (this.evaluationResults.score / this.evaluationResults.totalScore) * 100;
    
    if (percentage >= 80) {
      return 'score-excellent';
    } else if (percentage >= 60) {
      return 'score-good';
    } else if (percentage >= 40) {
      return 'score-average';
    } else {
      return 'score-poor';
    }
  }
  
  getScorePercentage(): number {
    if (!this.evaluationResults || !this.evaluationResults.score || !this.evaluationResults.totalScore) {
      return 0;
    }
    return Math.round((this.evaluationResults.score / this.evaluationResults.totalScore) * 100);
  }
}




