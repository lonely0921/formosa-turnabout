import { isFullDebriefUnlocked } from '../engine/saveStore';
import { soundEngine } from '../engine/soundEngine';
import type { CaseDefinition, MatchResult, PlayableRole } from '../engine/types';
import { createAudioControls, el } from './dom';

export interface VerdictScreenProps {
  caseDef: CaseDefinition;
  result: MatchResult;
  onReplayRole: (role: PlayableRole) => void;
  onSwitchRoleSelect: () => void;
  onBackCases: () => void;
  onOpenCodex: () => void;
}

export function renderVerdictScreen(container: HTMLElement, props: VerdictScreenProps): void {
  container.innerHTML = '';
  soundEngine.startBgm('verdict');

  const roleTitleMap: Record<PlayableRole, string> = {
    green: '林青嵐（偏綠思維辯士）',
    blue: '周明遠（偏藍思維辯士）',
    judge: '陳衡正（第三方審判長）',
  };

  const nav = el('header', { className: 'top-nav' }, [
    el('div', { className: 'top-nav-left' }, [
      el(
        'button',
        {
          id: 'btn-verdict-to-cases',
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            soundEngine.stopBgm();
            soundEngine.playUiClick();
            props.onBackCases();
          },
        },
        '◀ 返回案件選單',
      ),
      el('span', { className: 'brand-mini' }, `${props.caseDef.episodeNumber} ・ 庭審宣判結算`),
    ]),
    createAudioControls(soundEngine),
  ]);

  const metricsGrid = el('div', { className: 'metrics-grid' });

  if (props.result.role !== 'judge') {
    const scaleVal = props.result.finalScale ?? 0;
    const advVal = props.result.selfScaleAdvantage ?? 0;
    const scaleLeader =
      scaleVal > 0
        ? `綠方領先 +${scaleVal}`
        : scaleVal < 0
          ? `藍方領先 +${Math.abs(scaleVal)}`
          : '完全持平 (0)';

    metricsGrid.append(
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '最終民意天平'),
        el('div', { className: 'metric-value' }, scaleLeader),
      ]),
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '己方淨優勢值（勝訴門檻 ≥ +4）'),
        el('div', { className: 'metric-value' }, `${advVal >= 0 ? '+' : ''}${advVal}`),
      ]),
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '剩餘公信力血條'),
        el('div', { className: 'metric-value' }, `${props.result.hpRemaining} / ${props.result.maxHp}`),
      ]),
    );
  } else if (props.result.judgeBreakdown) {
    const jb = props.result.judgeBreakdown;
    const verdictMap = {
      green: '偏綠改革方略占上風',
      blue: '偏藍現場檢討方略占上風',
      compromise: '雙向補強折衷判決',
    };
    metricsGrid.append(
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '公正總分（及格門檻 ≥ 60）'),
        el('div', { className: 'metric-value' }, `${jb.total} / 100`),
      ]),
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '程序與證據裁定'),
        el('div', { className: 'metric-value' }, `${jb.procedure} / 40`),
      ]),
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '邏輯謬誤識破'),
        el('div', { className: 'metric-value' }, `${jb.fallacy} / 30`),
      ]),
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '判決與記帳本自洽'),
        el('div', { className: 'metric-value' }, `${jb.consistency} / 30`),
      ]),
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '最終判決主文'),
        el('div', { className: 'metric-value', style: 'font-size: 1rem;' }, verdictMap[jb.chosenVerdict]),
      ]),
      el('div', { className: 'metric-tile' }, [
        el('div', { className: 'metric-label' }, '裁判公信力'),
        el('div', { className: 'metric-value' }, `${props.result.hpRemaining} / ${props.result.maxHp}`),
      ]),
    );
  }

  const otherRoles: Array<{ role: PlayableRole; label: string; cls: string }> = (
    [
      { role: 'green', label: '挑戰偏綠方・林青嵐', cls: 'btn-green' },
      { role: 'blue', label: '挑戰偏藍方・周明遠', cls: 'btn-blue' },
      { role: 'judge', label: '挑戰審判長・陳衡正', cls: 'btn-primary' },
    ] as const
  ).filter((r) => r.role !== props.result.role);

  const unlockedDebrief = isFullDebriefUnlocked(props.caseDef.id);

  const card = el('section', { className: 'verdict-card', id: 'verdict-summary-card' }, [
    el('div', { className: 'verdict-top' }, [
      el('div', { style: 'flex: 1;' }, [
        el('div', { className: 'case-badge', style: 'margin-bottom: 8px;' }, roleTitleMap[props.result.role]),
        el(
          'h1',
          { style: 'margin: 0; font-family: var(--font-serif); font-size: 1.85rem; color: var(--wood-dark);' },
          props.result.outcomeTitle,
        ),
        el('p', { style: 'margin: 8px 0 0; font-size: 0.96rem; color: #3e342c;' }, props.result.outcomeSummary),
      ]),
      el('div', { className: `grade-stamp ${props.result.isWin ? 'is-win' : ''}`, id: 'verdict-grade-stamp' }, [
        el('span', { className: 'grade-letter' }, props.result.grade),
        el('span', { className: 'grade-caption' }, props.result.isWin ? 'VERDICT WIN' : 'DEBRIEF'),
      ]),
    ]),
    metricsGrid,
    props.result.judgeBreakdown
      ? el('div', { className: 'inspector-box', style: 'margin-top: 0;' }, [
          el('h3', {}, '審理記帳本與主文自洽度講評'),
          el('p', {}, props.result.judgeBreakdown.consistencyFeedback),
        ])
      : false,
    el('div', { className: 'dossier-card' }, [
      el('div', { className: 'card-title' }, '本庭關鍵攻防／裁決紀錄'),
      props.result.highlights.length > 0
        ? el(
            'ul',
            { className: 'highlights-list', style: 'margin-top: 8px;' },
            props.result.highlights.map((h) => el('li', {}, h)),
          )
        : el('p', { className: 'card-fact', style: 'margin-top:6px;' }, '本庭未留下特別攻防紀錄，下次可嘗試積極威懾與王牌連擊！'),
    ]),
    el('div', { style: 'display:flex; gap:10px; flex-wrap:wrap; align-items:center;' }, [
      el(
        'button',
        {
          id: 'btn-replay-current',
          type: 'button',
          className: 'btn btn-secondary',
          style: 'color: #1e1915; border-color: #9e8a6f;',
          onClick: () => {
            soundEngine.playUiClick();
            props.onReplayRole(props.result.role);
          },
        },
        '↻ 重新挑戰此視角（換張王牌試試）',
      ),
      ...otherRoles.map((other) =>
        el(
          'button',
          {
            id: `btn-switch-role-${other.role}`,
            type: 'button',
            className: `btn ${other.cls}`,
            onClick: () => {
              soundEngine.playUiClick();
              props.onReplayRole(other.role);
            },
          },
          other.label,
        ),
      ),
      el(
        'button',
        {
          id: 'btn-verdict-codex',
          type: 'button',
          className: 'btn btn-primary',
          onClick: () => {
            soundEngine.playUiClick();
            props.onOpenCodex();
          },
        },
        unlockedDebrief ? '★ 開啟三視角完整復盤報告' : '查看復盤進度與謬誤圖鑑',
      ),
      el(
        'button',
        {
          id: 'btn-verdict-role-select',
          type: 'button',
          className: 'btn btn-secondary',
          style: 'color: #1e1915; border-color: #9e8a6f;',
          onClick: () => {
            soundEngine.stopBgm();
            soundEngine.playUiClick();
            props.onSwitchRoleSelect();
          },
        },
        '返回視角選單',
      ),
    ]),
  ]);

  const shell = el('main', { className: 'page-shell' }, [nav, card]);
  container.appendChild(shell);
}
