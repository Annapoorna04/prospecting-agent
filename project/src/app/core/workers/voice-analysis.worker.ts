/// <reference lib="webworker" />

interface WorkerConfig {
  voiceThreshold: number;
  sampleRate: number;
  fftSize: number;
}

interface FrequencyPeak {
  frequency: number;
  amplitude: number;
}

interface VoiceAnalysisMessage {
  type: 'configure' | 'analyze';
  config?: WorkerConfig;
  frequencyData?: ArrayBuffer;
  timestamp?: number;
}

interface AnalysisResult {
  type: 'analysis';
  result: {
    audioLevel: number;
    isVoiceDetected: boolean;
    confidence: number;
    multipleVoices: boolean;
    characteristics: {
      hasVoiceFrequencies: boolean;
      dominantFrequency: number;
      suspiciousPattern: boolean;
    };
  };
}

let config: WorkerConfig = {
  voiceThreshold: 50,
  sampleRate: 44100,
  fftSize: 256
};

// Frequency history for temporal analysis
const voiceFrequencyHistory: number[] = [];
const FREQUENCY_HISTORY_SIZE = 50;

// Multiple voice detection history
const peakPatternHistory: Array<{ peaks: number; spread: number; ranges: number; timestamp: number }> = [];
const PEAK_PATTERN_HISTORY_SIZE = 20;

self.onmessage = function(e: MessageEvent<VoiceAnalysisMessage>) {
  const { type, config: workerConfig, frequencyData, timestamp } = e.data;

  if (type === 'configure') {
    if (workerConfig) {
      config = workerConfig;
      self.postMessage({ type: 'ready' });
    }
    return;
  }

  if (type === 'analyze' && frequencyData) {
    try {
      // Convert ArrayBuffer to Uint8Array (zero-copy view)
      const dataArray = new Uint8Array(frequencyData);

      const result = analyzeAudioData(dataArray, timestamp || Date.now());

      const response: AnalysisResult = {
        type: 'analysis',
        result
      };

      self.postMessage(response);
    } catch (error) {
      self.postMessage({
        type: 'error',
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
};

function analyzeAudioData(dataArray: Uint8Array, timestamp: number) {
  // Calculate audio level
  const audioLevel = calculateAudioLevel(dataArray);

  // Analyze voice characteristics (CPU-intensive)
  const characteristics = analyzeVoiceCharacteristics(dataArray);

  // Update frequency history
  if (characteristics.dominantFrequency > 0) {
    voiceFrequencyHistory.push(characteristics.dominantFrequency);
    if (voiceFrequencyHistory.length > FREQUENCY_HISTORY_SIZE) {
      voiceFrequencyHistory.shift();
    }
  }

  // Check if voice is detected
  const isVoiceDetected = isVoiceInAudioLevel(audioLevel, characteristics);

  // Detect multiple voices (CPU-intensive)
  const multipleVoices = detectMultipleVoices(
    characteristics.frequencyPeaks,
    characteristics.voiceRatio,
    audioLevel
  );

  return {
    audioLevel,
    isVoiceDetected,
    confidence: characteristics.confidence,
    multipleVoices,
    characteristics: {
      hasVoiceFrequencies: characteristics.hasVoiceFrequencies,
      dominantFrequency: characteristics.dominantFrequency,
      suspiciousPattern: detectSuspiciousPatterns()
    }
  };
}

function calculateAudioLevel(dataArray: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) {
    sum += dataArray[i];
  }
  return sum / dataArray.length;
}

function analyzeVoiceCharacteristics(dataArray: Uint8Array): {
  confidence: number;
  hasVoiceFrequencies: boolean;
  frequencyPeaks: FrequencyPeak[];
  voiceRatio: number;
  dominantFrequency: number;
} {
  const frequencyPeaks: FrequencyPeak[] = [];
  const binSize = config.sampleRate / config.fftSize;

  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) {
    sum += dataArray[i];
  }
  const avgAudioLevel = sum / dataArray.length;

  for (let i = 0; i < dataArray.length; i++) {
    if (dataArray[i] > config.voiceThreshold) {
      const frequency = i * binSize;
      if (frequency >= 80 && frequency <= 400) {
        frequencyPeaks.push({
          frequency,
          amplitude: dataArray[i]
        });
      }
    }
  }

  const baseConfidence = Math.min(100, (frequencyPeaks.length / 5) * 100);
  let audioLevelBoost = 0;
  if (avgAudioLevel > config.voiceThreshold) {
    audioLevelBoost = Math.min(40, (avgAudioLevel - config.voiceThreshold) / 1.5);
  }
  const confidence = Math.min(100, baseConfidence + audioLevelBoost);

  const voiceRatio = Math.min(1, frequencyPeaks.length / 10);

  const dominantPeak = frequencyPeaks.reduce(
    (best, cur) => (cur.amplitude > best.amplitude ? cur : best),
    { frequency: 0, amplitude: 0 }
  );

  return {
    confidence,
    hasVoiceFrequencies: frequencyPeaks.length > 0,
    frequencyPeaks,
    voiceRatio,
    dominantFrequency: dominantPeak.frequency
  };
}

function detectMultipleVoices(
  frequencyPeaks: FrequencyPeak[],
  voiceRatio: number,
  avgAudioLevel: number
): boolean {
  // First, filter out background noise - require higher minimum audio level
  const MIN_AUDIO_LEVEL_FOR_MULTIPLE_VOICE = config.voiceThreshold * 0.85; // 85% of voice threshold
  if (avgAudioLevel < MIN_AUDIO_LEVEL_FOR_MULTIPLE_VOICE) {
    return false;
  }

  // Filter peaks to only include significant ones (above threshold * 0.7)
  const significantPeaks = frequencyPeaks.filter(p => p.amplitude > config.voiceThreshold * 0.7);

  // Require at least 5 significant peaks
  if (significantPeaks.length < 5) {
    return false;
  }

  const peaks = significantPeaks;

  // Analyze frequency distribution with balanced ranges
  const lowFreq = peaks.filter(p => p.frequency < 150);
  const midFreq = peaks.filter(p => p.frequency >= 150 && p.frequency < 250);
  const highFreq = peaks.filter(p => p.frequency >= 250 && p.frequency <= 400);

  // Get max amplitudes for each range
  const getMaxAmplitude = (peakArray: FrequencyPeak[]): number => {
    if (peakArray.length === 0) return 0;
    let max = peakArray[0].amplitude;
    for (let i = 1; i < peakArray.length; i++) {
      if (peakArray[i].amplitude > max) {
        max = peakArray[i].amplitude;
      }
    }
    return max;
  };

  const lowAmplitude = getMaxAmplitude(lowFreq);
  const midAmplitude = getMaxAmplitude(midFreq);
  const highAmplitude = getMaxAmplitude(highFreq);

  // Stricter amplitude thresholds - require at least 65% of threshold
  // Require at least 2 peaks in each range
  const hasLow = lowFreq.length >= 2 && lowAmplitude > config.voiceThreshold * 0.65;
  const hasMid = midFreq.length >= 2 && midAmplitude > config.voiceThreshold * 0.65;
  const hasHigh = highFreq.length >= 2 && highAmplitude > config.voiceThreshold * 0.65;

  const activeRanges = [hasLow, hasMid, hasHigh].filter(Boolean).length;
  const hasMultipleRanges = activeRanges >= 2;

  // Check frequency spread
  const frequencySpread = getFrequencySpread(peaks);
  const hasWideSpread = frequencySpread > 150; // Require >150Hz spread

  // Calculate amplitude differences between ranges
  const amplitudeDiff1 = Math.abs(lowAmplitude - midAmplitude);
  const amplitudeDiff2 = Math.abs(midAmplitude - highAmplitude);
  const amplitudeDiff3 = Math.abs(lowAmplitude - highAmplitude);
  const maxAmplitudeDiff = Math.max(amplitudeDiff1, amplitudeDiff2, amplitudeDiff3);
  const hasDistinctAmplitudes = maxAmplitudeDiff > config.voiceThreshold * 0.25;

  // Check for distinct frequency clusters
  const sortedFreqs = peaks.map(p => p.frequency).sort((a, b) => a - b);
  let clusterCount = 0;
  let clusterStart = 0;
  const CLUSTER_THRESHOLD = 35; // Hz

  for (let i = 1; i < sortedFreqs.length; i++) {
    if (sortedFreqs[i] - sortedFreqs[clusterStart] > CLUSTER_THRESHOLD) {
      clusterCount++;
      clusterStart = i;
    }
  }
  clusterCount++; // Count the last cluster
  const hasMultipleClusters = clusterCount >= 3; // Require at least 3 distinct clusters

  // Stricter multiple voice detection - require at least 3 out of 4 indicators
  let criteriaMet = 0;
  if (hasMultipleRanges) criteriaMet++;
  if (hasWideSpread) criteriaMet++;
  if (hasDistinctAmplitudes) criteriaMet++;
  if (hasMultipleClusters) criteriaMet++;

  // Strong combination: multiple ranges + wide spread + 5+ significant peaks
  const strongMultipleVoice = hasMultipleRanges && hasWideSpread && peaks.length >= 5;

  // Stricter detection: require at least 3 criteria AND 5+ peaks
  // OR: Strong combination (all three conditions must be met)
  return (criteriaMet >= 3 && peaks.length >= 5) || strongMultipleVoice;
}

function getFrequencySpread(peaks: FrequencyPeak[]): number {
  if (peaks.length === 0) return 0;
  const frequencies = peaks.map(p => p.frequency);
  return Math.max(...frequencies) - Math.min(...frequencies);
}

function isVoiceInAudioLevel(audioLevel: number, characteristics: any): boolean {
  const hasConfidence = characteristics.confidence >= 20;
  const hasHighAudioLevel = audioLevel >= 70;
  return audioLevel >= config.voiceThreshold &&
         characteristics.hasVoiceFrequencies &&
         (hasConfidence || hasHighAudioLevel);
}

function detectSuspiciousPatterns(): boolean {
  if (voiceFrequencyHistory.length < FREQUENCY_HISTORY_SIZE) return false;
  let patternCount = 0;
  for (let i = 1; i < voiceFrequencyHistory.length; i++) {
    if (Math.abs(voiceFrequencyHistory[i] - voiceFrequencyHistory[i - 1]) > 50) {
      patternCount++;
    }
  }
  return patternCount > 5;
}

