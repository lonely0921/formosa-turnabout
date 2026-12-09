import { soundEngine } from '../engine/soundEngine';
import type { CaseDefinition, EvidenceCard, PlayableRole } from '../engine/types';
import { createAudioControls, el } from './dom';

export interface PrepLoadoutProps {
  caseDef: CaseDefinition;
  role: PlayableRole;
  onBackRoles: () => void;
  onBeginTrial: (selectedAceIds: string[]) => void;
}

const MAX_SELECT = 3;

export function renderPrepLoadoutScreen(container: HTMLElement, props: PrepLoadoutProps): void {
  container.innerHTML = '';

  const acePool = props.caseDef.acePools[props.role];
  const selectedIds = new Set<string>();
  let inspectedCard: EvidenceCard = props.caseDef.baseCards[0];

  const roleLabels: Record<PlayableRole, { name: string; aceTitle: string; aceHint: string }> = {
    green: {
      name: '林青嵐（偏綠思維辯士）',
      aceTitle: '二、自選王牌戰術卡（6 選 3 帶上場）',
      aceHint: '基礎卷宗已確保絕不卡關；挑出最契合你戰略的 3 張王牌卡，在攻防中解鎖強力逆轉連擊與回復公信力！',
    },
    blue: {
      name: '周明遠（偏藍思維辯士）',
      aceTitle: '二、自選王牌戰術卡（6 選 3 帶上場）',
      aceHint: '基礎卷宗已確保絕不卡關；挑出最犀利的 3 張實務與學術王牌，揭露紙面條文與教室現實之落差！',
    },
    judge: {
      name: '陳衡正（第三方審判長）',
      aceTitle: '二、自選審理基準工具（6 選 3 帶上場）',
      aceHint: '審判長同樣須做庭前籌備！挑選 3 項審理基準工具，可在關鍵裁決揪出高階話術與解鎖進階判決理由！',
    },
  };

  const info = roleLabels[props.role];

  const counterEl = el('span', { className: 'counter-pill', id: 'loadout-counter' }, `已選 0 / ${MAX_SELECT}`);
  const beginBtn = el(
    'button',
    {
      id: 'btn-begin-trial',
      type: 'button',
      className: 'btn btn-primary',
      disabled: true,
      onClick: () => {
        if (selectedIds.size !== MAX_SELECT) return;
        soundEngine.playGavel();
        props.onBeginTrial(Array.from(selectedIds));
      },
    },
    '請先挑選 3 張王牌／工具',
  );

  const inspectorBox = el('div', { className: 'inspector-box', id: 'card-inspector' });
  const updateInspector = (card: EvidenceCard) => {
    inspectedCard = card;
    inspectorBox.innerHTML = '';
    inspectorBox.append(
      el('h3', {}, `卷宗詳情：${card.title}`),
      el('p', {}, [el('strong', {}, '核心事實：'), card.keyFact]),
      el('p', {}, [el('strong', {}, '完整摘要：'), card.summary]),
      el('p', { style: 'color: #6b5842; font-size: 0.78rem;' }, `資料來源：${card.sourceNote}`),
    );
  };
  updateInspector(inspectedCard);

  const baseList = el('div', { className: 'card-stack' });
  const baseCardButtons: HTMLButtonElement[] = [];

  for (const card of props.caseDef.baseCards) {
    const btn = el(
      'button',
      {
        type: 'button',
        className: `dossier-card ${card.id === inspectedCard.id ? 'is-inspected' : ''}`,
        id: `base-card-${card.id}`,
        onClick: () => {
          soundEngine.playUiClick();
          baseCardButtons.forEach((b) => b.classList.remove('is-inspected'));
          btn.classList.add('is-inspected');
          updateInspector(card);
        },
      },
      [
        el('div', { className: 'card-top-line' }, [
          el('span', { className: 'card-title' }, card.title),
          el('span', { className: 'card-tag' }, card.strategyTag),
        ]),
        el('div', { className: 'card-sub' }, card.subtitle),
        el('p', { className: 'card-fact' }, card.keyFact),
      ],
    );
    baseCardButtons.push(btn);
    baseList.appendChild(btn);
  }

  const aceGrid = el('div', { className: 'ace-grid' });
  const aceButtons = new Map<string, HTMLButtonElement>();

  const syncSelectionUi = () => {
    const count = selectedIds.size;
    counterEl.textContent = `已選 ${count} / ${MAX_SELECT}`;
    counterEl.className = count === MAX_SELECT ? 'counter-pill ready' : 'counter-pill';
    beginBtn.disabled = count !== MAX_SELECT;
    beginBtn.textContent =
      count === MAX_SELECT ? '帶齊卷宗・正式開庭 ▶' : `還需挑選 ${MAX_SELECT - count} 張`;

    for (const [id, btn] of aceButtons.entries()) {
      const isSel = selectedIds.has(id);
      btn.classList.toggle('is-selected', isSel);
      const tagEl = btn.querySelector('.card-tag');
      if (tagEl) {
        const card = acePool.find((c) => c.id === id);
        tagEl.textContent = isSel ? '✓ 已裝袋' : card?.strategyTag ?? '可選';
      }
    }
  };

  for (const card of acePool) {
    const btn = el(
      'button',
      {
        type: 'button',
        className: 'dossier-card',
        id: `ace-card-${card.id}`,
        onClick: () => {
          soundEngine.playUiClick();
          updateInspector(card);
          if (selectedIds.has(card.id)) {
            selectedIds.delete(card.id);
          } else if (selectedIds.size < MAX_SELECT) {
            selectedIds.add(card.id);
          }
          syncSelectionUi();
        },
      },
      [
        el('div', { className: 'card-top-line' }, [
          el('span', { className: 'card-title' }, card.title),
          el('span', { className: 'card-tag' }, card.strategyTag),
        ]),
        el('div', { className: 'card-sub' }, card.subtitle),
        el('p', { className: 'card-fact' }, card.summary),
        el('div', { className: 'card-effect' }, `★ ${card.effectHint}`),
      ],
    );
    aceButtons.set(card.id, btn);
    aceGrid.appendChild(btn);
  }

  const nav = el('header', { className: 'top-nav' }, [
    el('div', { className: 'top-nav-left' }, [
      el(
        'button',
        {
          id: 'btn-back-roles',
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            soundEngine.playUiClick();
            props.onBackRoles();
          },
        },
        '◀ 重選視角',
      ),
      el('span', { className: 'brand-mini' }, `戰前備料階段 ・ ${info.name}`),
    ]),
    createAudioControls(soundEngine),
  ]);

  const layout = el('section', { className: 'loadout-layout' }, [
    el('div', { className: 'dossier-panel' }, [
      el('div', { className: 'panel-heading' }, [
        el('h2', {}, '一、常駐基礎卷宗（固定攜帶・零卡關）'),
        el('span', { className: 'counter-pill ready' }, '4 / 4 已配備'),
      ]),
      el(
        'p',
        { style: 'margin: 0 0 12px; font-size: 0.84rem; color: #5a4e43;' },
        '點選任一卷宗可預覽核心事實與出處；以下 4 份基本資料已足敷破解全部必解矛盾。',
      ),
      baseList,
      inspectorBox,
    ]),
    el('div', { className: 'dossier-panel' }, [
      el('div', { className: 'panel-heading' }, [
        el('h2', {}, info.aceTitle),
        counterEl,
      ]),
      el('p', { style: 'margin: 0 0 12px; font-size: 0.84rem; color: #5a4e43;' }, info.aceHint),
      aceGrid,
    ]),
  ]);

  const footer = el('footer', { className: 'loadout-footer' }, [
    el(
      'div',
      { style: 'font-size: 0.88rem; color: #e6d7bd;' },
      '提示：開庭後隨時可按快捷鍵 [E] 或點擊右上角「卷宗袋」查閱詳細條文與王牌卡。',
    ),
    el('div', { style: 'display:flex; gap:10px; align-items:center;' }, [
      el(
        'button',
        {
          id: 'btn-quick-pick',
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            soundEngine.playUiClick();
            selectedIds.clear();
            acePool.slice(0, MAX_SELECT).forEach((c) => selectedIds.add(c.id));
            syncSelectionUi();
          },
        },
        '一鍵推薦配卡',
      ),
      beginBtn,
    ]),
  ]);

  const shell = el('main', { className: 'page-shell' }, [nav, layout, footer]);
  container.appendChild(shell);
}
