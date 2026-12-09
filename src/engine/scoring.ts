import type {
  CaseDefinition,
  JudgeReasonChoice,
  MatchGrade,
  MatchResult,
  PlayableRole,
  RulingLedger,
} from './types';

export const MAX_HP = 5;
export const MIN_SCALE = -50;
export const MAX_SCALE = 50;

export function clampScale(scale: number): number {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round(scale)));
}

export function clampHp(hp: number): number {
  return Math.max(0, Math.min(MAX_HP, Math.round(hp)));
}

export function calculateDebaterResult(
  caseId: string,
  role: 'green' | 'blue',
  scale: number,
  hp: number,
  highlights: string[],
  timestamp = Date.now(),
): MatchResult {
  const clampedScale = clampScale(scale);
  const clampedHp = clampHp(hp);
  const selfAdv = role === 'green' ? clampedScale : -clampedScale;
  const roleName = role === 'green' ? '林青嵐（偏綠思維辯士）' : '周明遠（偏藍思維辯士）';

  if (clampedHp <= 0) {
    return {
      caseId,
      role,
      grade: 'F',
      outcomeTitle: '論點崩盤・敗訴退場',
      outcomeSummary: `${roleName}因多次誤舉無關證據或陷入邏輯漏洞，公信力歸零，無法說服審判庭與陪審團。`,
      isWin: false,
      hpRemaining: 0,
      maxHp: MAX_HP,
      finalScale: clampedScale,
      selfScaleAdvantage: selfAdv,
      highlights,
      timestamp,
    };
  }

  let grade: MatchGrade;
  let outcomeTitle: string;
  let outcomeSummary: string;
  let isWin: boolean;

  if (selfAdv >= 24 && clampedHp >= 4) {
    grade = 'S';
    outcomeTitle = '完勝・逆轉全場';
    outcomeSummary = `${roleName}精準抓出對手論述矛盾，並活用戰前挑選的王牌資料完成壓軸逆轉，成功將多數民意推向己方！`;
    isWin = true;
  } else if (selfAdv >= 12 && clampedHp >= 2) {
    grade = 'A';
    outcomeTitle = '勝訴・力壓全場';
    outcomeSummary = `${roleName}在交互詰問中站穩實證立場，邏輯脈絡清晰且具現場說服力，贏得明確多數支持。`;
    isWin = true;
  } else if (selfAdv >= 4 && clampedHp >= 1) {
    grade = 'B';
    outcomeTitle = '險勝・說服多數';
    outcomeSummary = `${roleName}雖歷經幾番苦戰，仍靠關鍵事證守住陣腳，以些微差距取得多數陪審團認同。`;
    isWin = true;
  } else {
    grade = 'C';
    isWin = false;
    if (selfAdv >= -3) {
      outcomeTitle = '旗鼓相當・平手拉鋸';
      outcomeSummary = `雙方論點各有得失、天平幾乎維持中立，${roleName}未能拉開決定性優勢以達成勝訴門檻。`;
    } else {
      outcomeTitle = '惜敗・略遜一籌';
      outcomeSummary = `${roleName}撐完全場但民意天平仍傾向對手，可檢視戰前王牌卡搭配與關鍵矛盾點再次挑戰！`;
    }
  }

  return {
    caseId,
    role,
    grade,
    outcomeTitle,
    outcomeSummary,
    isWin,
    hpRemaining: clampedHp,
    maxHp: MAX_HP,
    finalScale: clampedScale,
    selfScaleAdvantage: selfAdv,
    highlights,
    timestamp,
  };
}

export function calculateJudgeConsistency(
  ledger: RulingLedger,
  chosenVerdict: 'green' | 'blue' | 'compromise',
  chosenReasons: Pick<JudgeReasonChoice, 'alignsWith' | 'bonusScore'>[],
): { consistencyScore: number; feedback: string } {
  const diff = ledger.greenWeight - ledger.blueWeight;

  let baseScore = 0;
  let ledgerNarrative = '';

  if (diff >= 2) {
    if (chosenVerdict === 'green') {
      baseScore = 22;
      ledgerNarrative = '你在審理過程中採認較多綠方成立的實證爭點，最終主文亦與記帳本紀錄高度一致，說理連貫嚴謹。';
    } else if (chosenVerdict === 'compromise') {
      baseScore = 16;
      ledgerNarrative = '場上採認結果略傾向綠方論點，但你選擇平衡折衷主文並顧及雙邊教學衝擊，尚屬穩健裁量。';
    } else {
      baseScore = 6;
      ledgerNarrative = '矛盾警訊：你在前兩幕多數裁決採認綠方論點成立，最終卻未附充分翻盤事證而逕判藍方勝訴，造成裁決前後背離。';
    }
  } else if (diff <= -2) {
    if (chosenVerdict === 'blue') {
      baseScore = 22;
      ledgerNarrative = '你在審理過程中採認較多藍方指出的現場與脈絡爭點，最終主文與記帳本累積證據高度吻合。';
    } else if (chosenVerdict === 'compromise') {
      baseScore = 16;
      ledgerNarrative = '場上採認結果略傾向藍方論點，但你以整合修法折衷作為最終判決，兼具雙方關懷但略淡化前述勝出爭點。';
    } else {
      baseScore = 6;
      ledgerNarrative = '矛盾警訊：你在前兩幕多數裁決採認藍方異議成立，最終主文卻直接判綠方占上風，理由說服力受損。';
    }
  } else {
    if (chosenVerdict === 'compromise') {
      baseScore = 22;
      ledgerNarrative = '場上記帳本顯示雙方各自成立核心實證爭點、旗鼓相當，你作出「雙向補強折衷」判決最為精準自洽！';
    } else {
      baseScore = 18;
      ledgerNarrative = '雙方在場上成立的爭點比重接近，你據實擇一裁定略占上風並明確點出權衡理由，具備合理說理基礎。';
    }
  }

  let reasonScore = 0;
  let alignedCount = 0;
  for (const reason of chosenReasons) {
    if (reason.alignsWith.includes(chosenVerdict)) {
      alignedCount += 1;
      reasonScore += 4 + (reason.bonusScore ?? 0);
    }
  }

  const totalConsistency = Math.max(0, Math.min(30, baseScore + reasonScore));
  const reasonNote =
    alignedCount === chosenReasons.length && chosenReasons.length > 0
      ? '所選判決理由皆精準支撐主文。'
      : '部分判決理由與所選主文方向未完全契合，扣減部分說理自洽分。';

  return {
    consistencyScore: totalConsistency,
    feedback: `${ledgerNarrative} ${reasonNote}`.trim(),
  };
}

export function calculateJudgeResult(
  caseId: string,
  procedureScore: number,
  fallacyScore: number,
  consistencyScore: number,
  consistencyFeedback: string,
  chosenVerdict: 'green' | 'blue' | 'compromise',
  hp: number,
  highlights: string[],
  timestamp = Date.now(),
): MatchResult {
  const clampedHp = clampHp(hp);
  const proc = Math.max(0, Math.min(40, Math.round(procedureScore)));
  const fall = Math.max(0, Math.min(30, Math.round(fallacyScore)));
  const cons = Math.max(0, Math.min(30, Math.round(consistencyScore)));
  const total = proc + fall + cons;

  if (clampedHp <= 0) {
    return {
      caseId,
      role: 'judge',
      grade: 'F',
      outcomeTitle: '輿論炎上・遭聯署撤換',
      outcomeSummary: '審判長因屢次誤判程序或縱容明顯邏輯謬誤，喪失雙方與旁聽席信賴，公信力歸零被迫休庭撤換。',
      isWin: false,
      hpRemaining: 0,
      maxHp: MAX_HP,
      judgeBreakdown: {
        procedure: proc,
        fallacy: fall,
        consistency: cons,
        total,
        consistencyFeedback,
        chosenVerdict,
      },
      highlights,
      timestamp,
    };
  }

  let grade: MatchGrade;
  let outcomeTitle: string;
  let outcomeSummary: string;
  let isWin: boolean;

  if (total >= 90 && clampedHp >= 4) {
    grade = 'S';
    outcomeTitle = '鐵面青天・經典裁決';
    outcomeSummary = '精準落槌維持程序正義、零容忍邏輯謬誤，並依場上事證寫出無懈可擊的自洽判決書！';
    isWin = true;
  } else if (total >= 75 && clampedHp >= 3) {
    grade = 'A';
    outcomeTitle = '明察秋毫・公正服眾';
    outcomeSummary = '能清楚區分法規事實與話術攻擊，判決理由緊扣庭審紀錄，贏得兩造與旁聽席高度敬重。';
    isWin = true;
  } else if (total >= 60 && clampedHp >= 1) {
    grade = 'B';
    outcomeTitle = '稱職審判長';
    outcomeSummary = '大致守住辯論程序與基本公正度，雖有少數細節可再追問深化，仍順利完成合理宣判。';
    isWin = true;
  } else {
    grade = 'C';
    outcomeTitle = '爭議判決・仍需磨練';
    outcomeSummary = '裁定準確度或判決自洽性未達合格標準（需達 60 分），建議善用審理工具並對照記帳本重新審理！';
    isWin = false;
  }

  return {
    caseId,
    role: 'judge',
    grade,
    outcomeTitle,
    outcomeSummary,
    isWin,
    hpRemaining: clampedHp,
    maxHp: MAX_HP,
    judgeBreakdown: {
      procedure: proc,
      fallacy: fall,
      consistency: cons,
      total,
      consistencyFeedback,
      chosenVerdict,
    },
    highlights,
    timestamp,
  };
}

export function validateCaseScript(caseDef: CaseDefinition): string[] {
  const errors: string[] = [];
  const baseCardIds = new Set(caseDef.baseCards.map((c) => c.id));
  const roles: PlayableRole[] = ['green', 'blue', 'judge'];

  for (const role of roles) {
    const script = caseDef.roleScripts[role];
    const roleAceIds = new Set(caseDef.acePools[role].map((c) => c.id));
    const allRoleCardIds = new Set([...baseCardIds, ...roleAceIds]);

    if (!script.scenes[script.startSceneId]) {
      errors.push(`[${role}] Missing startSceneId "${script.startSceneId}"`);
    }

    for (const [sceneId, scene] of Object.entries(script.scenes)) {
      if (scene.id !== sceneId) {
        errors.push(`[${role}] Scene key "${sceneId}" does not match scene.id "${scene.id}"`);
      }

      if (scene.type === 'dialogue') {
        if (scene.nextSceneId !== '__VERDICT__' && !script.scenes[scene.nextSceneId]) {
          errors.push(`[${role}] Dialogue scene "${sceneId}" points to missing nextSceneId "${scene.nextSceneId}"`);
        }
      } else if (scene.type === 'choice') {
        if (scene.options.length < 2) {
          errors.push(`[${role}] Choice scene "${sceneId}" has fewer than 2 options`);
        }
        const unlockedCount = scene.options.filter((opt) => !opt.requiredCardId).length;
        if (unlockedCount < 2) {
          errors.push(`[${role}] Choice scene "${sceneId}" must keep at least 2 always-available options to avoid soft-locks`);
        }
        for (const opt of scene.options) {
          if (opt.requiredCardId && !allRoleCardIds.has(opt.requiredCardId)) {
            errors.push(`[${role}] Choice "${sceneId}/${opt.id}" references unknown card "${opt.requiredCardId}"`);
          }
          if (opt.nextSceneId !== '__VERDICT__' && !script.scenes[opt.nextSceneId]) {
            errors.push(`[${role}] Choice "${sceneId}/${opt.id}" points to missing nextSceneId "${opt.nextSceneId}"`);
          }
        }
      } else if (scene.type === 'cross_exam') {
        if (scene.nextSceneId !== '__VERDICT__' && !script.scenes[scene.nextSceneId]) {
          errors.push(`[${role}] CrossExam "${sceneId}" points to missing nextSceneId "${scene.nextSceneId}"`);
        }

        const baseSolvableContradictions = scene.statements.filter(
          (st) =>
            st.isContradiction &&
            Array.isArray(st.validBaseCardIds) &&
            st.validBaseCardIds.some((cid) => baseCardIds.has(cid)),
        );
        if (baseSolvableContradictions.length === 0) {
          errors.push(
            `[${role}] CrossExam "${sceneId}" has NO contradiction solvable by baseCards (soft-lock risk!)`,
          );
        }

        for (const st of scene.statements) {
          for (const cid of st.validBaseCardIds ?? []) {
            if (!baseCardIds.has(cid)) {
              errors.push(`[${role}] Statement "${sceneId}/${st.id}" validBaseCardId "${cid}" is not in baseCards`);
            }
          }
          for (const cid of st.validAceCardIds ?? []) {
            if (!roleAceIds.has(cid)) {
              errors.push(`[${role}] Statement "${sceneId}/${st.id}" validAceCardId "${cid}" is not in role acePool`);
            }
          }
        }

        if (scene.aceFollowupPrompt) {
          for (const opt of scene.aceFollowupPrompt.options) {
            if (!roleAceIds.has(opt.cardId)) {
              errors.push(`[${role}] AceFollowup in "${sceneId}" references unknown card "${opt.cardId}"`);
            }
          }
        }
      } else if (scene.type === 'judge_dilemma') {
        if (scene.nextSceneId !== '__VERDICT__' && !script.scenes[scene.nextSceneId]) {
          errors.push(`[${role}] JudgeDilemma "${sceneId}" points to missing nextSceneId "${scene.nextSceneId}"`);
        }
        const alwaysAvailable = scene.options.filter((opt) => !opt.requiredToolId);
        if (!alwaysAvailable.some((opt) => opt.isCorrect)) {
          errors.push(`[${role}] JudgeDilemma "${sceneId}" must have at least 1 always-available correct option`);
        }
        for (const opt of scene.options) {
          if (opt.requiredToolId && !roleAceIds.has(opt.requiredToolId)) {
            errors.push(`[${role}] JudgeDilemma "${sceneId}/${opt.id}" references unknown tool "${opt.requiredToolId}"`);
          }
        }
      } else if (scene.type === 'judge_verdict') {
        if (scene.verdictChoices.length < 3) {
          errors.push(`[${role}] JudgeVerdict "${sceneId}" should offer green/blue/compromise choices`);
        }
        for (const r of scene.reasonChoices) {
          if (r.requiredToolId && !roleAceIds.has(r.requiredToolId)) {
            errors.push(`[${role}] JudgeVerdict reason "${r.id}" references unknown tool "${r.requiredToolId}"`);
          }
        }
      }
    }
  }

  return errors;
}
