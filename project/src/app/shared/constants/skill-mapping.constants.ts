export interface ISkillMapping {
  [key: string]: string;
}

export interface ISkillData {
  originalSkill: string;
  mappedSkill?: string;
  confidence: number;
  matchedFromMaster?: boolean;
}

export class SkillMappingService {
  private static skillLog: ISkillData[] = [];

  /**
   * Logs skill data for analysis and debugging
   * @param originalSkill - The original skill name received
   * @param mappedSkill - The mapped skill name (if any)
   * @param confidence - Confidence score of the mapping
   * @param matchedFromMaster - Whether it was found in master data
   */
  static logSkillData(originalSkill: string, mappedSkill?: string, confidence: number = 0, matchedFromMaster: boolean = false): void {
    this.skillLog.push({
      originalSkill,
      mappedSkill,
      confidence,
      matchedFromMaster
    });
  }

  /**
   * Gets the skill log for analysis
   * @returns Array of logged skill data
   */
  static getSkillLog(): ISkillData[] {
    return [...this.skillLog];
  }

  /**
   * Clears the skill log
   */
  static clearSkillLog(): void {
    this.skillLog = [];
  }

  /**
   * Validates if a skill name meets basic criteria
   * @param skillName - The skill name to validate
   * @returns True if the skill is valid
   */
  static isValidSkill(skillName: string): boolean {
    if (!skillName || skillName.length < 2) {
      return false;
    }

    if (!/[a-zA-Z]/.test(skillName)) {
      return false;
    }

    // Only blacklist obvious non-skills
    const obviousNonSkills = ['n/a', 'na', 'tbd', 'todo', 'pending', 'temp', 'test'];
    const lowerSkillName = skillName.toLowerCase();
    
    return !obviousNonSkills.some(nonSkill => 
      lowerSkillName.includes(nonSkill.toLowerCase())
    );
  }

  /**
   * Finds the best matching skill from master data using intelligent matching
   * @param skillName - The skill name to match
   * @param masterSkills - Array of master skills to match against
   * @returns Object with matched skill and confidence score
   */
  static findBestMatch(skillName: string, masterSkills: any[]): { skill: any; confidence: number } | null {
    if (!masterSkills || masterSkills.length === 0) {
      return null;
    }

    const skillNameLower = skillName.toLowerCase();
    let bestMatch = null;
    let bestConfidence = 0;

    for (const masterSkill of masterSkills) {
      const masterSkillName = masterSkill.skillName?.toLowerCase() || '';
      let confidence = 0;

      // Exact match
      if (masterSkillName === skillNameLower) {
        confidence = 100;
      }
      // Clean match (remove special characters)
      else if (confidence === 0) {
        const cleanMasterName = masterSkillName.replace(/[^a-z0-9\s]/g, ' ').trim();
        const cleanSkillName = skillNameLower.replace(/[^a-z0-9\s]/g, ' ').trim();
        if (cleanMasterName === cleanSkillName && cleanMasterName.length > 0) {
          confidence = 95;
        }
      }
      // Partial match
      else if (confidence === 0) {
        const lengthDiff = Math.abs(masterSkillName.length - skillNameLower.length);
        const maxLength = Math.max(masterSkillName.length, skillNameLower.length);
        const lengthRatio = lengthDiff / maxLength;

        if (lengthRatio <= 0.3) {
          if (masterSkillName.includes(skillNameLower) || skillNameLower.includes(masterSkillName)) {
            confidence = Math.round(90 - (lengthRatio * 100));
          }
        }
      }
      // Word-based matching
      else if (confidence === 0) {
        const masterWords = masterSkillName.split(/\s+/).filter((w: string) => w.length > 2);
        const skillWords = skillNameLower.split(/\s+/).filter((w: string) => w.length > 2);

        if (masterWords.length > 1 || skillWords.length > 1) {
          const commonWords = masterWords.filter((mw: string) => skillWords.some((sw: string) =>
            mw === sw || (mw.length > 3 && sw.length > 3 && (mw.includes(sw) || sw.includes(mw)))
          ));

          if (commonWords.length > 0 && commonWords.length >= Math.min(masterWords.length, skillWords.length) * 0.7) {
            confidence = Math.round(60 + (commonWords.length / Math.max(masterWords.length, skillWords.length)) * 20);
          }
        }
      }

      if (confidence > bestConfidence) {
        bestConfidence = confidence;
        bestMatch = masterSkill;
      }
    }

    return bestMatch && bestConfidence >= 60 ? { skill: bestMatch, confidence: bestConfidence } : null;
  }

  /**
   * Processes skills dynamically without hard-coded mappings
   * @param skills - Array of skill objects from parsed data
   * @param masterSkills - Array of master skills
   * @returns Array of processed skills with mapping information
   */
  static processSkillsDynamically(skills: any[], masterSkills: any[]): any[] {
    const processedSkills: any[] = [];
    
    for (const skillObj of skills) {
      const skillName = (skillObj.skill ?? '').trim();
      
      if (!this.isValidSkill(skillName)) {
        this.logSkillData(skillName, undefined, 0, false);
        continue;
      }

      const match = this.findBestMatch(skillName, masterSkills);
      
      if (match) {
        this.logSkillData(skillName, match.skill.skillName, match.confidence, true);
        processedSkills.push({
          ...skillObj,
          mappedSkill: match.skill,
          confidence: match.confidence
        });
      } else {
        this.logSkillData(skillName, skillName, 0, false);
        // Keep original skill if no match found
        processedSkills.push({
          ...skillObj,
          mappedSkill: null,
          confidence: 0
        });
      }
    }

    return processedSkills;
  }

  /**
   * Generates a report of skill mapping statistics
   * @returns Object with mapping statistics
   */
  static generateMappingReport(): any {
    const log = this.getSkillLog();
    const totalSkills = log.length;
    const matchedSkills = log.filter(item => item.matchedFromMaster).length;
    const unmatchedSkills = totalSkills - matchedSkills;
    const averageConfidence = log.reduce((sum, item) => sum + item.confidence, 0) / totalSkills || 0;

    return {
      totalSkills,
      matchedSkills,
      unmatchedSkills,
      matchRate: totalSkills > 0 ? (matchedSkills / totalSkills * 100).toFixed(2) + '%' : '0%',
      averageConfidence: averageConfidence.toFixed(2),
      unmatchedSkillsList: log.filter(item => !item.matchedFromMaster).map(item => item.originalSkill)
    };
  }

  /**
   * Displays a formatted analysis of skill data in the console
   * @param skills - Array of skill objects from parsed data
   * @param masterSkills - Array of master skills
   */
  static analyzeAndDisplaySkills(skills: any[], masterSkills: any[]): void {
    console.log('\n🔍 SKILL ANALYSIS REPORT');
    console.log('='.repeat(50));
    
    // Clear previous log
    this.clearSkillLog();
    
    // Show raw skills data first
    console.log(`📋 RAW SKILLS DATA RECEIVED (${skills.length} skills):`);
    skills.forEach((skill, index) => {
      console.log(`   ${index + 1}. "${skill.skill}" (Experience: ${skill.yearsOfExperience || 'N/A'})`);
    });
    
    // Process skills
    const processedSkills = this.processSkillsDynamically(skills, masterSkills);
    const report = this.generateMappingReport();
    
    // Display summary
    console.log(`\n📊 SUMMARY:`);
    console.log(`   Total skills received: ${report.totalSkills}`);
    console.log(`   Successfully matched: ${report.matchedSkills}`);
    console.log(`   Unmatched skills: ${report.unmatchedSkills}`);
    console.log(`   Match rate: ${report.matchRate}`);
    console.log(`   Average confidence: ${report.averageConfidence}%`);
    
    // Display matched skills
    const matchedSkills = processedSkills.filter(s => s.mappedSkill);
    if (matchedSkills.length > 0) {
      console.log(`\n✅ MATCHED SKILLS (${matchedSkills.length}):`);
      matchedSkills.forEach(skill => {
        console.log(`   "${skill.skill}" → "${skill.mappedSkill.skillName}" (${skill.confidence}% confidence)`);
      });
    }
    
    // Display unmatched skills
    const unmatchedSkills = processedSkills.filter(s => !s.mappedSkill);
    if (unmatchedSkills.length > 0) {
      console.log(`\n❌ UNMATCHED SKILLS (${unmatchedSkills.length}):`);
      unmatchedSkills.forEach(skill => {
        console.log(`   "${skill.skill}" - No match found`);
      });
    }
    
    // Display master skills for reference
    console.log(`\n📋 MASTER SKILLS REFERENCE (${masterSkills.length} total):`);
    const skillNames = masterSkills.map(s => s.skillName).sort();
    console.log(`   Available skills: ${skillNames.join(', ')}`);
    
    console.log('\n' + '='.repeat(50));
  }
}

/**
 * USAGE EXAMPLES:
 * 
 * // Import the service
 * import { SkillMappingService } from '../../../../shared/constants/skill-mapping.constants';
 * 
 * // Analyze and display skills data (recommended)
 * SkillMappingService.analyzeAndDisplaySkills(parsedSkills, masterSkills);
 * 
 * // Process skills dynamically
 * const processedSkills = SkillMappingService.processSkillsDynamically(parsedSkills, masterSkills);
 * 
 * // Get mapping report
 * const report = SkillMappingService.generateMappingReport();
 * console.log('Skill Mapping Report:', report);
 * 
 * // Get skill log for analysis
 * const skillLog = SkillMappingService.getSkillLog();
 * console.log('Skill Processing Log:', skillLog);
 */
