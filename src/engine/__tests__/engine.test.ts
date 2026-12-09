import { describe, it, expect, beforeEach } from 'bun:test';
import { case01Curriculum } from '../../data/case01_curriculum';
import {
  calculateDebaterResult,
  calculateJudgeConsistency,
  calculateJudgeResult,
  clampHp,
  clampScale,
  validateCaseScript,
} from '../scoring';
import {
  clearSaveData,
  getRoleRecord,
  isFullDebriefUnlocked,
  isRoleCleared,
  recordMatchResult,
} from '../saveStore';
import type { RulingLedger } from '../types';

describe('scoring engine', () => {
  it('clamps scale and hp cleanly', () => {
    expect(clampScale(120)).toBe(50);
    expect(clampScale(-90)).toBe(-50);
    expect(clampScale(13.6)).toBe(14);
    expect(clampHp(9)).toBe(5);
    expect(clampHp(-3)).toBe(0);
  });

  it('scores debater grades S / A / B / C / F for both Green and Blue roles', () => {
    const sGreen = calculateDebaterResult('case01_curriculum', 'green', 26, 4, ['h1']);
    expect(sGreen.grade).toBe('S');
    expect(sGreen.isWin).toBe(true);
    expect(sGreen.selfScaleAdvantage).toBe(26);

    // Blue wins when scale is negative
    const sBlue = calculateDebaterResult('case01_curriculum', 'blue', -25, 5, []);
    expect(sBlue.grade).toBe('S');
    expect(sBlue.isWin).toBe(true);
    expect(sBlue.selfScaleAdvantage).toBe(25);

    const aBlue = calculateDebaterResult('case01_curriculum', 'blue', -14, 2, []);
    expect(aBlue.grade).toBe('A');
    expect(aBlue.isWin).toBe(true);

    const bGreen = calculateDebaterResult('case01_curriculum', 'green', 4, 1, []);
    expect(bGreen.grade).toBe('B');
    expect(bGreen.isWin).toBe(true);

    const cTie = calculateDebaterResult('case01_curriculum', 'green', 0, 5, []);
    expect(cTie.grade).toBe('C');
    expect(cTie.isWin).toBe(false);
    expect(cTie.outcomeTitle).toContain('平手');

    const cLoss = calculateDebaterResult('case01_curriculum', 'blue', 12, 3, []);
    expect(cLoss.grade).toBe('C');
    expect(cLoss.isWin).toBe(false);
    expect(cLoss.outcomeTitle).toContain('惜敗');

    // HP 0 always forces F even if scale was ahead
    const fDrop = calculateDebaterResult('case01_curriculum', 'green', 40, 0, []);
    expect(fDrop.grade).toBe('F');
    expect(fDrop.isWin).toBe(false);
  });

  it('evaluates judge consistency neutrally against the player RulingLedger', () => {
    const greenLedger: RulingLedger = {
      entries: [
        { act: 2, side: 'green', summary: '條文事實成立', weight: 2 },
        { act: 3, side: 'green', summary: '研究補充成立', weight: 1 },
      ],
      greenWeight: 3,
      blueWeight: 0,
      neutralWeight: 0,
    };

    const aligned = calculateJudgeConsistency(greenLedger, 'green', [
      { alignsWith: ['green', 'compromise'] },
      { alignsWith: ['green', 'compromise'] },
    ]);
    expect(aligned.consistencyScore).toBe(30);

    const contradictory = calculateJudgeConsistency(greenLedger, 'blue', [
      { alignsWith: ['green', 'compromise'] },
      { alignsWith: ['green', 'compromise'] },
    ]);
    expect(contradictory.consistencyScore).toBe(6);
    expect(contradictory.feedback).toContain('矛盾警訊');

    const balancedLedger: RulingLedger = {
      entries: [
        { act: 2, side: 'green', summary: '條文成立', weight: 2 },
        { act: 3, side: 'blue', summary: '現場學分成立', weight: 2 },
      ],
      greenWeight: 2,
      blueWeight: 2,
      neutralWeight: 1,
    };

    const balancedVerdict = calculateJudgeConsistency(balancedLedger, 'compromise', [
      { alignsWith: ['green', 'compromise'] },
      { alignsWith: ['blue', 'compromise'], bonusScore: 4 },
    ]);
    expect(balancedVerdict.consistencyScore).toBe(30);
  });

  it('scores judge grades S / A / B / C / F properly', () => {
    expect(
      calculateJudgeResult('case01_curriculum', 38, 28, 28, 'ok', 'compromise', 5, []).grade,
    ).toBe('S');
    expect(
      calculateJudgeResult('case01_curriculum', 30, 24, 24, 'ok', 'green', 3, []).grade,
    ).toBe('A');
    expect(
      calculateJudgeResult('case01_curriculum', 26, 18, 20, 'ok', 'blue', 2, []).grade,
    ).toBe('B');
    expect(
      calculateJudgeResult('case01_curriculum', 20, 15, 16, 'ok', 'compromise', 4, []).grade,
    ).toBe('C');
    expect(
      calculateJudgeResult('case01_curriculum', 40, 30, 30, 'ok', 'compromise', 0, []).grade,
    ).toBe('F');
  });
});

describe('case01 script integrity (zero soft-lock guarantee)', () => {
  it('validates all scenes, card references, and base-solvable contradictions across all 3 roles', () => {
    const errors = validateCaseScript(case01Curriculum);
    expect(errors).toEqual([]);
  });
});

describe('saveStore multi-role persistence', () => {
  beforeEach(() => {
    clearSaveData();
  });

  it('preserves best grade per role and unlocks full debrief after all 3 roles cleared (>= B)', () => {
    expect(isFullDebriefUnlocked('case01_curriculum')).toBe(false);

    recordMatchResult(calculateDebaterResult('case01_curriculum', 'green', 28, 5, []));
    expect(isRoleCleared('case01_curriculum', 'green')).toBe(true);
    expect(getRoleRecord('case01_curriculum', 'green')?.bestGrade).toBe('S');

    // A lower replay shouldn't downgrade bestGrade
    recordMatchResult(calculateDebaterResult('case01_curriculum', 'green', 5, 2, []));
    expect(getRoleRecord('case01_curriculum', 'green')?.bestGrade).toBe('S');
    expect(getRoleRecord('case01_curriculum', 'green')?.attempts).toBe(2);

    // C grade does NOT unlock role clear
    recordMatchResult(calculateDebaterResult('case01_curriculum', 'blue', 2, 4, []));
    expect(isRoleCleared('case01_curriculum', 'blue')).toBe(false);

    // Winning blue (>= B) unlocks blue
    recordMatchResult(calculateDebaterResult('case01_curriculum', 'blue', -14, 3, []));
    expect(isRoleCleared('case01_curriculum', 'blue')).toBe(true);
    expect(isFullDebriefUnlocked('case01_curriculum')).toBe(false);

    // Winning judge (>= B) unlocks full debrief report
    recordMatchResult(
      calculateJudgeResult('case01_curriculum', 32, 24, 24, 'consistent', 'compromise', 4, []),
    );
    expect(isRoleCleared('case01_curriculum', 'judge')).toBe(true);
    expect(isFullDebriefUnlocked('case01_curriculum')).toBe(true);
  });
});
