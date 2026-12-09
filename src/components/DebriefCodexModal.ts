import { getClearedRoleCount, isFullDebriefUnlocked, isRoleCleared } from '../engine/saveStore';
import { soundEngine } from '../engine/soundEngine';
import type { CaseDefinition } from '../engine/types';
import { el } from './dom';

export function openDebriefCodexModal(caseDef: CaseDefinition): void {
  const existing = document.getElementById('modal-codex');
  if (existing) existing.remove();

  const unlocked = isFullDebriefUnlocked(caseDef.id);
  const clearedCount = getClearedRoleCount(caseDef.id);
  let activeTab: 'debrief' | 'fallacies' = 'debrief';

  const bodyContainer = el('div');

  const renderBody = () => {
    bodyContainer.innerHTML = '';

    if (activeTab === 'debrief') {
      if (!unlocked) {
        bodyContainer.appendChild(
          el('div', { className: 'card-stack' }, [
            el('div', { className: 'inspector-box', style: 'margin-top:0;' }, [
              el('h3', {}, `三視角全通關進度：${clearedCount} / 3 視角（須各達 B 級以上）`),
              el(
                'p',
                {},
                `已完成視角：${isRoleCleared(caseDef.id, 'green') ? '✓ 偏綠方' : '○ 偏綠方'} ｜ ${isRoleCleared(caseDef.id, 'blue') ? '✓ 偏藍方' : '○ 偏藍方'} ｜ ${isRoleCleared(caseDef.id, 'judge') ? '✓ 審判長' : '○ 審判長'}`,
              ),
              el(
                'p',
                {},
                '完成三方視角後即可解鎖雙方核心強項與論述盲點的深度總復盤！目前可先查閱「共同認可基礎事實」與「邏輯謬誤圖鑑」。',
              ),
            ]),
            el('div', { className: 'dossier-card' }, [
              el('div', { className: 'card-title' }, '目前已知・兩造共同認可的基礎事實'),
              el(
                'ul',
                { className: 'highlights-list', style: 'margin-top: 8px;' },
                caseDef.debriefReport.sharedFacts.map((fact) => el('li', {}, fact)),
              ),
            ]),
          ]),
        );
      } else {
        const rep = caseDef.debriefReport;
        bodyContainer.appendChild(
          el('div', { className: 'card-stack' }, [
            el('div', { className: 'inspector-box', style: 'margin-top:0;' }, [
              el('h3', {}, rep.headline),
              el('p', {}, '恭喜通關三方視角！以下是本議題超越政黨立場的結構化復盤：'),
            ]),
            el('div', { className: 'dossier-card', style: 'border-left: 5px solid #146b4b;' }, [
              el('div', { className: 'card-title' }, rep.greenCore.title),
              el('p', { className: 'card-sub', style: 'margin-top:6px;' }, '最具說服力基礎：'),
              el(
                'ul',
                { className: 'highlights-list' },
                rep.greenCore.strengths.map((s) => el('li', {}, s)),
              ),
              el('p', { className: 'card-sub', style: 'margin-top:8px;' }, '常見論述盲點：'),
              el(
                'ul',
                { className: 'highlights-list' },
                rep.greenCore.blindSpots.map((s) => el('li', {}, s)),
              ),
            ]),
            el('div', { className: 'dossier-card', style: 'border-left: 5px solid #1c447c;' }, [
              el('div', { className: 'card-title' }, rep.blueCore.title),
              el('p', { className: 'card-sub', style: 'margin-top:6px;' }, '最具說服力基礎：'),
              el(
                'ul',
                { className: 'highlights-list' },
                rep.blueCore.strengths.map((s) => el('li', {}, s)),
              ),
              el('p', { className: 'card-sub', style: 'margin-top:8px;' }, '常見論述盲點：'),
              el(
                'ul',
                { className: 'highlights-list' },
                rep.blueCore.blindSpots.map((s) => el('li', {}, s)),
              ),
            ]),
            el('div', { className: 'dossier-card' }, [
              el('div', { className: 'card-title' }, '核心政策權衡與雙贏方向'),
              el(
                'ul',
                { className: 'highlights-list', style: 'margin-top: 6px;' },
                rep.keyTradeoffs.map((t) => el('li', {}, t)),
              ),
            ]),
          ]),
        );
      }
    } else {
      bodyContainer.appendChild(
        el(
          'div',
          { className: 'card-stack' },
          caseDef.fallacyCodex.map((entry) =>
            el('div', { className: 'dossier-card' }, [
              el('div', { className: 'card-top-line' }, [
                el('span', { className: 'card-title' }, `${entry.name}（${entry.englishName}）`),
                el('span', { className: 'card-tag' }, '思辨圖鑑'),
              ]),
              el('p', { className: 'card-fact', style: 'margin-top:6px;' }, [
                el('strong', {}, '定義：'),
                entry.definition,
              ]),
              el('p', { className: 'card-fact', style: 'margin-top:6px;' }, [
                el('strong', {}, '本案實例：'),
                entry.caseExample,
              ]),
              el('p', { className: 'card-effect' }, `反制心法：${entry.counterTip}`),
            ]),
          ),
        ),
      );
    }
  };

  const tabDebrief = el(
    'button',
    {
      id: 'tab-debrief',
      type: 'button',
      className: 'tab-btn active',
      onClick: () => {
        soundEngine.playUiClick();
        activeTab = 'debrief';
        tabDebrief.classList.add('active');
        tabFallacies.classList.remove('active');
        renderBody();
      },
    },
    unlocked ? '★ 三視角議題復盤報告' : `議題復盤（${clearedCount}/3 解鎖）`,
  );

  const tabFallacies = el(
    'button',
    {
      id: 'tab-fallacies',
      type: 'button',
      className: 'tab-btn',
      onClick: () => {
        soundEngine.playUiClick();
        activeTab = 'fallacies';
        tabFallacies.classList.add('active');
        tabDebrief.classList.remove('active');
        renderBody();
      },
    },
    `辯論邏輯謬誤圖鑑（${caseDef.fallacyCodex.length} 項）`,
  );

  const backdrop = el('div', { className: 'modal-backdrop', id: 'modal-codex' }, [
    el('div', { className: 'modal-panel' }, [
      el('div', { className: 'modal-header' }, [
        el('h2', {}, `${caseDef.episodeNumber} ・ 多視角復盤與邏輯謬誤圖鑑`),
        el(
          'button',
          {
            id: 'btn-close-codex',
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            style: 'color: #1e1915; border-color: #bfa988;',
            onClick: () => {
              soundEngine.playUiClick();
              backdrop.remove();
            },
          },
          '關閉 ✕',
        ),
      ]),
      el('div', { className: 'tab-row' }, [tabDebrief, tabFallacies]),
      bodyContainer,
    ]),
  ]);

  renderBody();
  document.body.appendChild(backdrop);
}
