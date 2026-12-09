export type TopicCategory = 'culture' | 'economy' | 'politics' | 'military' | 'society';

export type PlayableRole = 'green' | 'blue' | 'judge';

export type SpeakerId = 'green' | 'blue' | 'judge' | 'narrator' | 'audience';

export type CharacterPose = 'normal' | 'object' | 'sweat' | 'gavel' | 'shock' | 'wide';

export type ShoutType =
  | 'holdit'
  | 'objection'
  | 'takethat'
  | 'sustained'
  | 'overruled'
  | 'order';

export type BgmMood = 'briefing' | 'trial' | 'cross_exam' | 'pursuit' | 'verdict' | 'silent';

export type MatchGrade = 'S' | 'A' | 'B' | 'C' | 'F';

export interface EvidenceCard {
  id: string;
  title: string;
  subtitle: string;
  cardType: 'base' | 'ace' | 'judge_tool';
  owner: 'shared' | PlayableRole;
  summary: string;
  keyFact: string;
  sourceNote: string;
  strategyTag: string;
  effectHint: string;
}

export interface DialogueLine {
  speaker: SpeakerId;
  speakerLabel?: string;
  pose: CharacterPose;
  text: string;
  shout?: ShoutType;
  sfx?: 'gavel' | 'slam' | 'objection' | 'damage' | 'scale_up' | 'scale_down';
  shake?: boolean;
  flash?: boolean;
}

export interface DialogueScene {
  id: string;
  type: 'dialogue';
  act: 1 | 2 | 3 | 4;
  actTitle: string;
  bgmMood: BgmMood;
  lines: DialogueLine[];
  nextSceneId: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  sublabel?: string;
  requiredCardId?: string;
  scaleDelta: number;
  hpDelta: number;
  hpRecover?: number;
  highlightTag?: string;
  highlightNote?: string;
  responseLines: DialogueLine[];
  nextSceneId: string;
}

export interface ChoiceScene {
  id: string;
  type: 'choice';
  act: 1 | 2 | 3 | 4;
  actTitle: string;
  bgmMood: BgmMood;
  prompt: string;
  contextLine: DialogueLine;
  options: ChoiceOption[];
}

export interface TestimonyStatement {
  id: string;
  indexLabel: string;
  speaker: 'green' | 'blue';
  pose: CharacterPose;
  text: string;
  pressLines: DialogueLine[];
  pressBonusScale?: number;
  isContradiction: boolean;
  validBaseCardIds?: string[];
  validAceCardIds?: string[];
  successLines?: DialogueLine[];
  aceSuccessLines?: DialogueLine[];
  baseScaleDelta?: number;
  aceScaleDelta?: number;
  aceHpRecover?: number;
  highlightNote?: string;
}

export interface AceFollowupOption {
  cardId: string;
  label: string;
  sublabel: string;
  scaleDelta: number;
  hpRecover?: number;
  highlightNote: string;
  responseLines: DialogueLine[];
}

export interface AceFollowupConfig {
  prompt: string;
  options: AceFollowupOption[];
  skipLabel: string;
  skipLines: DialogueLine[];
}

export interface CrossExamScene {
  id: string;
  type: 'cross_exam';
  act: 1 | 2 | 3 | 4;
  actTitle: string;
  bgmMood: BgmMood;
  testimonyTitle: string;
  opponentRole: 'green' | 'blue';
  introLines?: DialogueLine[];
  statements: TestimonyStatement[];
  wrongEvidenceLines: DialogueLine[];
  aceFollowupPrompt?: AceFollowupConfig;
  nextSceneId: string;
}

export interface JudgeOption {
  id: string;
  label: string;
  sublabel: string;
  shout?: ShoutType;
  requiredToolId?: string;
  procedureDelta: number;
  fallacyDelta: number;
  hpDelta: number;
  isCorrect: boolean;
  highlightNote?: string;
  ledgerEntry?: {
    side: 'green' | 'blue' | 'neutral';
    summary: string;
    weight: number;
  };
  responseLines: DialogueLine[];
}

export interface JudgeDilemmaScene {
  id: string;
  type: 'judge_dilemma';
  act: 1 | 2 | 3 | 4;
  actTitle: string;
  bgmMood: BgmMood;
  dilemmaTitle: string;
  dilemmaType: 'objection_ruling' | 'fallacy_spot' | 'evidence_demand';
  contextLines: DialogueLine[];
  prompt: string;
  options: JudgeOption[];
  nextSceneId: string;
}

export interface JudgeVerdictChoice {
  id: 'green' | 'blue' | 'compromise';
  label: string;
  description: string;
}

export interface JudgeReasonChoice {
  id: string;
  label: string;
  alignsWith: ('green' | 'blue' | 'compromise')[];
  requiredToolId?: string;
  bonusScore?: number;
}

export interface JudgeVerdictScene {
  id: string;
  type: 'judge_verdict';
  act: 4;
  actTitle: string;
  bgmMood: BgmMood;
  introLines: DialogueLine[];
  verdictChoices: JudgeVerdictChoice[];
  reasonChoices: JudgeReasonChoice[];
}

export type SceneNode =
  | DialogueScene
  | ChoiceScene
  | CrossExamScene
  | JudgeDilemmaScene
  | JudgeVerdictScene;

export interface RoleScript {
  startSceneId: string;
  scenes: Record<string, SceneNode>;
}

export interface RulingLedgerEntry {
  act: number;
  side: 'green' | 'blue' | 'neutral';
  summary: string;
  weight: number;
}

export interface RulingLedger {
  entries: RulingLedgerEntry[];
  greenWeight: number;
  blueWeight: number;
  neutralWeight: number;
}

export interface JudgeScoreBreakdown {
  procedure: number;
  fallacy: number;
  consistency: number;
  total: number;
  consistencyFeedback: string;
  chosenVerdict: 'green' | 'blue' | 'compromise';
}

export interface MatchResult {
  caseId: string;
  role: PlayableRole;
  grade: MatchGrade;
  outcomeTitle: string;
  outcomeSummary: string;
  isWin: boolean;
  hpRemaining: number;
  maxHp: 5;
  finalScale?: number;
  selfScaleAdvantage?: number;
  judgeBreakdown?: JudgeScoreBreakdown;
  highlights: string[];
  timestamp: number;
}

export interface DebriefReport {
  headline: string;
  greenCore: {
    title: string;
    strengths: string[];
    blindSpots: string[];
  };
  blueCore: {
    title: string;
    strengths: string[];
    blindSpots: string[];
  };
  sharedFacts: string[];
  keyTradeoffs: string[];
}

export interface FallacyCodexEntry {
  id: string;
  name: string;
  englishName: string;
  definition: string;
  caseExample: string;
  counterTip: string;
}

export interface CaseDefinition {
  id: string;
  episodeNumber: string;
  category: TopicCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  estimatedMinutes: string;
  baseCards: EvidenceCard[];
  acePools: Record<PlayableRole, EvidenceCard[]>;
  roleScripts: Record<PlayableRole, RoleScript>;
  debriefReport: DebriefReport;
  fallacyCodex: FallacyCodexEntry[];
}

export interface CaseCatalogItem {
  id: string;
  episodeNumber: string;
  category: TopicCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  status: 'playable' | 'coming_soon';
  greenHook: string;
  blueHook: string;
  judgeHook: string;
  estimatedMinutes: string;
}
