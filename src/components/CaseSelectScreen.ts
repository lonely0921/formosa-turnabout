import { CASES_CATALOG } from '../data/casesCatalog';
import { getClearedRoleCount, getRoleRecord, isFullDebriefUnlocked } from '../engine/saveStore';
import { soundEngine } from '../engine/soundEngine';
import { createAudioControls, el } from './dom';

export interface CaseSelectProps {
  onBackTitle: () => void;
  onSelectCase: (caseId: string) => void;
  onOpenCodex: (caseId: string) => void;
}

export function renderCaseSelectScreen(container: HTMLElement, props: CaseSelectProps): void {
  container.innerHTML = '';

  const nav = el('header', { className: 'top-nav' }, [
    el('div', { className: 'top-nav-left' }, [
      el(
        'button',
        {
          id: 'btn-back-title',
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            soundEngine.playUiClick();
            props.onBackTitle();
          },
        },
        '◀ 返回首頁',
      ),
      el('span', { className: 'brand-mini' }, '島嶼逆轉：思辨法庭'),
    ]),
    el('div', { className: 'top-nav-right' }, [
      el(
        'button',
        {
          id: 'btn-open-codex',
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            soundEngine.playUiClick();
            props.onOpenCodex('case01_curriculum');
          },
        },
        isFullDebriefUnlocked('case01_curriculum')
          ? '★ 復盤報告與謬誤圖鑑（已解鎖）'
          : '復盤與邏輯謬誤圖鑑',
      ),
      createAudioControls(soundEngine),
    ]),
  ]);

  const header = el('div', { className: 'section-header' }, [
    el('div', {}, [
      el('h1', {}, '五大領域案件檔案櫃'),
      el(
        'p',
        {},
        '涵蓋台灣「文化教育、經濟能源、政治憲政、軍事國防、社會民生」五大公共議題。第一案完整收錄三方視角與戰前挑卡備料，其餘四領域採結構化 JSON 劇本介面預留擴充！',
      ),
    ]),
  ]);

  const grid = el('div', { className: 'case-grid' });

  for (const item of CASES_CATALOG) {
    const isPlayable = item.status === 'playable';
    const greenRec = getRoleRecord(item.id, 'green');
    const blueRec = getRoleRecord(item.id, 'blue');
    const judgeRec = getRoleRecord(item.id, 'judge');
    const clearedCount = getClearedRoleCount(item.id);

    const card = el(
      'article',
      {
        className: isPlayable ? 'case-folder' : 'case-folder is-coming-soon',
        id: `case-card-${item.id}`,
      },
      [
        el('div', {}, [
          el('div', { className: 'case-meta-row' }, [
            el('span', { className: 'case-badge' }, `${item.episodeNumber} ・ ${item.categoryLabel}`),
            el(
              'span',
              { className: `case-status-pill ${isPlayable ? 'playable' : 'soon'}` },
              isPlayable ? `可遊玩（已通關 ${clearedCount}/3 視角）` : '劇本擴充預留中',
            ),
          ]),
          el('h2', { style: 'margin-top: 10px;' }, item.title),
          el('p', { className: 'case-subtitle', style: 'margin-top: 6px;' }, item.subtitle),
          el('p', { className: 'case-summary', style: 'margin-top: 8px;' }, item.summary),
        ]),
        el('div', {}, [
          el('div', { className: 'role-progress-strip', style: 'margin-bottom: 12px;' }, [
            el('div', { className: 'role-badge-mini' }, [
              el('span', {}, '綠方'),
              el('span', { className: 'grade-tag' }, greenRec ? greenRec.bestGrade : '未'),
            ]),
            el('div', { className: 'role-badge-mini' }, [
              el('span', {}, '藍方'),
              el('span', { className: 'grade-tag' }, blueRec ? blueRec.bestGrade : '未'),
            ]),
            el('div', { className: 'role-badge-mini' }, [
              el('span', {}, '裁判'),
              el('span', { className: 'grade-tag' }, judgeRec ? judgeRec.bestGrade : '未'),
            ]),
          ]),
          isPlayable
            ? el(
                'button',
                {
                  id: `btn-enter-case-${item.id}`,
                  type: 'button',
                  className: 'btn btn-primary',
                  style: 'width: 100%;',
                  onClick: () => {
                    soundEngine.playUiClick();
                    props.onSelectCase(item.id);
                  },
                },
                '開啟案件卷宗・選擇登場視角 ▶',
              )
            : el(
                'div',
                {
                  style:
                    'padding: 9px 12px; border-radius: 6px; background: rgba(35,22,15,0.08); font-size: 0.8rem; color: #544739;',
                },
                `預留三方攻防焦點：${item.judgeHook}`,
              ),
        ]),
      ],
    );
    grid.appendChild(card);
  }

  const shell = el('main', { className: 'page-shell' }, [nav, header, grid]);
  container.appendChild(shell);
}
