import { soundEngine } from '../engine/soundEngine';
import type { CaseDefinition, EvidenceCard, PlayableRole } from '../engine/types';
import { el } from './dom';

export interface EvidenceDrawerOptions {
  caseDef: CaseDefinition;
  role: PlayableRole;
  selectedAceIds: string[];
  presentMode: boolean;
  onPresentCard?: (card: EvidenceCard) => void;
  onClose?: () => void;
}

export function openEvidenceDrawer(opts: EvidenceDrawerOptions): () => void {
  const existing = document.getElementById('evidence-drawer-backdrop');
  if (existing) existing.remove();

  const aceCards = opts.caseDef.acePools[opts.role].filter((c) => opts.selectedAceIds.includes(c.id));

  const renderCardItem = (card: EvidenceCard, isAce: boolean) =>
    el(
      'div',
      {
        className: 'dossier-card',
        id: `drawer-card-${card.id}`,
        style: isAce ? 'border-left: 4px solid #c6922c;' : 'border-left: 4px solid #472b1b;',
      },
      [
        el('div', { className: 'card-top-line' }, [
          el('span', { className: 'card-title' }, card.title),
          el('span', { className: 'card-tag' }, isAce ? `王牌／工具・${card.strategyTag}` : `常駐・${card.strategyTag}`),
        ]),
        el('div', { className: 'card-sub' }, card.subtitle),
        el('p', { className: 'card-fact' }, [el('strong', {}, '核心事實：'), card.keyFact]),
        el('p', { className: 'card-fact', style: 'margin-top:4px; color:#5a4e43;' }, card.summary),
        el('div', { className: 'card-effect' }, `出處：${card.sourceNote}`),
        opts.presentMode
          ? el(
              'button',
              {
                id: `btn-present-${card.id}`,
                type: 'button',
                className: 'btn btn-vermilion btn-sm',
                style: 'width: 100%; margin-top: 10px;',
                onClick: () => {
                  backdrop.remove();
                  opts.onPresentCard?.(card);
                },
              },
              '異議！出示此證據 ▶',
            )
          : false,
      ],
    );

  const backdrop = el(
    'div',
    {
      className: 'drawer-backdrop',
      id: 'evidence-drawer-backdrop',
      onClick: (ev) => {
        if (ev.target === backdrop) {
          soundEngine.playUiClick();
          backdrop.remove();
          opts.onClose?.();
        }
      },
    },
    [
      el('aside', { className: 'drawer-panel', id: 'evidence-drawer-panel' }, [
        el('div', { className: 'modal-header', style: 'margin-bottom: 4px;' }, [
          el(
            'h2',
            { style: 'font-size: 1.15rem;' },
            opts.presentMode ? '選擇要出示的證據（喊出「異議！」）' : '隨身卷宗袋',
          ),
          el(
            'button',
            {
              id: 'btn-close-drawer',
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              style: 'color: #1e1915; border-color: #bfa988;',
              onClick: () => {
                soundEngine.playUiClick();
                backdrop.remove();
                opts.onClose?.();
              },
            },
            '關閉 ✕',
          ),
        ]),
        opts.presentMode
          ? el(
              'div',
              {
                style:
                  'padding: 10px 12px; border-radius: 6px; background: #fff3cd; color: #5c3d00; font-size: 0.82rem; font-weight: 700;',
              },
              '提示：請確認你正停在「藏有矛盾」的證詞句上再出示證據！舉證錯誤會扣除 1 格公信力。',
            )
          : false,
        el('div', { className: 'card-stack' }, [
          el(
            'div',
            { style: 'font-size:0.84rem; font-weight:700; color:#472b1b;' },
            `常駐基礎卷宗（${opts.caseDef.baseCards.length} 張）`,
          ),
          ...opts.caseDef.baseCards.map((c) => renderCardItem(c, false)),
          el(
            'div',
            { style: 'font-size:0.84rem; font-weight:700; color:#8f5c0c; margin-top:6px;' },
            opts.role === 'judge'
              ? `審理基準工具（${aceCards.length} 項）`
              : `戰前自選王牌卡（${aceCards.length} 張）`,
          ),
          ...aceCards.map((c) => renderCardItem(c, true)),
        ]),
      ]),
    ],
  );

  document.body.appendChild(backdrop);
  return () => backdrop.remove();
}
