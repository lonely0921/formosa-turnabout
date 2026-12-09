import { getRoleRecord } from '../engine/saveStore';
import { soundEngine } from '../engine/soundEngine';
import type { CaseDefinition, PlayableRole } from '../engine/types';
import { createAudioControls, el } from './dom';

export interface RoleSelectProps {
  caseDef: CaseDefinition;
  onBackCases: () => void;
  onSelectRole: (role: PlayableRole) => void;
}

export function renderRoleSelectScreen(container: HTMLElement, props: RoleSelectProps): void {
  container.innerHTML = '';

  const nav = el('header', { className: 'top-nav' }, [
    el('div', { className: 'top-nav-left' }, [
      el(
        'button',
        {
          id: 'btn-back-cases',
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            soundEngine.playUiClick();
            props.onBackCases();
          },
        },
        '◀ 返回案件選單',
      ),
      el('span', { className: 'brand-mini' }, `${props.caseDef.episodeNumber} ・ ${props.caseDef.title}`),
    ]),
    createAudioControls(soundEngine),
  ]);

  const header = el('div', { className: 'section-header' }, [
    el('div', {}, [
      el('h1', {}, '選擇你的出庭視角'),
      el(
        'p',
        {},
        '同一場 108 課綱之辯，三個截然不同的位置與勝利條件。通關全部三方視角即可解鎖完整多視角復盤報告！',
      ),
    ]),
  ]);

  const roleConfigs: Array<{
    role: PlayableRole;
    name: string;
    faction: string;
    portrait: string;
    stanceSummary: string;
    winRule: string;
    btnClass: string;
    btnText: string;
  }> = [
    {
      role: 'green',
      name: '林青嵐（32 歲）',
      faction: '偏綠思維辯士 ・ 本土素養改革派',
      portrait: './assets/char_green_normal.jpg',
      stanceSummary:
        '文化法制律師。擅長以課綱白紙黑字條文、民主審議與多元素養研究反擊「去中化／禁止古文」指控，同時必須承接 6 學分與現場落差的追問。',
      winRule: '勝利條件：守住公信力血條（> 0），靠威懾與舉證「異議！」將民意天平推向綠方（結算 ≥ +4 分即勝訴）。',
      btnClass: 'btn-green',
      btnText: '以林青嵐視角出庭 ▶',
    },
    {
      role: 'blue',
      name: '周明遠（41 歲）',
      faction: '偏藍思維辯士 ・ 憲政脈絡穩健派',
      portrait: './assets/char_blue_normal.jpg',
      stanceSummary:
        '憲政與教育政策學者。擅長揭露「紙面自由 vs 升學事實課綱」落差、8→6 學分縮水與主題式碎片化衝擊，同時避免落入反對本土史的陷阱。',
      winRule: '勝利條件：守住公信力血條（> 0），用實務數據將民意天平推向藍方（結算藍方領先 ≥ 4 分即勝訴）。',
      btnClass: 'btn-blue',
      btnText: '以周明遠視角出庭 ▶',
    },
    {
      role: 'judge',
      name: '陳衡正（56 歲）',
      faction: '第三方裁判 ・ 獨立審判長',
      portrait: './assets/char_judge_normal.jpg',
      stanceSummary:
        '公民思辨法庭首席審判長。「本庭只認邏輯與實證，不看黨證！」即時拍槌裁決雙方異議成立與否、識破邏輯謬誤並累積〈審理記帳本〉。',
      winRule: '勝利條件：不預設政黨誰該贏！維持公信力（> 0）且「程序 40 + 謬誤 30 + 判決自洽 30」總分達 60 分以上即通關！',
      btnClass: 'btn-primary',
      btnText: '以陳衡正視角主審 ▶',
    },
  ];

  const grid = el('div', { className: 'role-grid' });

  for (const cfg of roleConfigs) {
    const rec = getRoleRecord(props.caseDef.id, cfg.role);
    const card = el('article', { className: `role-card role-${cfg.role}`, id: `card-role-${cfg.role}` }, [
      el('div', { className: 'role-portrait-wrap' }, [
        el('img', {
          src: cfg.portrait,
          alt: `${cfg.name} 立繪`,
        }),
        rec
          ? el('div', { className: 'role-saved-grade' }, `最佳評級：${rec.bestGrade}（${rec.attempts} 次）`)
          : false,
      ]),
      el('div', { className: 'role-card-body' }, [
        el('span', { className: `role-faction-tag ${cfg.role}` }, cfg.faction),
        el('h2', {}, cfg.name),
        el('p', { style: 'margin: 0; font-size: 0.87rem; color: #3b3129;' }, cfg.stanceSummary),
        el('div', { className: 'role-win-box' }, [
          el('strong', {}, '玩法與勝負公式'),
          cfg.winRule,
        ]),
        el(
          'button',
          {
            id: `role-${cfg.role}`,
            type: 'button',
            className: `btn ${cfg.btnClass}`,
            style: 'width: 100%; margin-top: auto;',
            onClick: () => {
              soundEngine.playUiClick();
              props.onSelectRole(cfg.role);
            },
          },
          cfg.btnText,
        ),
      ]),
    ]);
    grid.appendChild(card);
  }

  const shell = el('main', { className: 'page-shell' }, [nav, header, grid]);
  container.appendChild(shell);
}
