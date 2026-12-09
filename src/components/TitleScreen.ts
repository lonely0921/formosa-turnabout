import { soundEngine } from '../engine/soundEngine';
import { createAudioControls, el } from './dom';

export interface TitleScreenProps {
  onStart: () => void;
}

export function renderTitleScreen(container: HTMLElement, props: TitleScreenProps): void {
  container.innerHTML = '';

  let howToModal: HTMLElement | null = null;

  const openHowTo = () => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    if (howToModal) return;

    howToModal = el('div', { className: 'modal-backdrop', id: 'modal-howto' }, [
      el('div', { className: 'modal-panel' }, [
        el('div', { className: 'modal-header' }, [
          el('h2', {}, '思辨法庭・規則與三方勝利條件'),
          el(
            'button',
            {
              id: 'btn-close-howto',
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              style: 'color: #1e1915; border-color: #bfa988;',
              onClick: () => {
                howToModal?.remove();
                howToModal = null;
              },
            },
            '關閉 ✕',
          ),
        ]),
        el('div', { className: 'card-stack' }, [
          el('div', { className: 'dossier-card' }, [
            el('div', { className: 'card-title' }, '一、扮演辯士（偏綠思維 林青嵐 ／ 偏藍思維 周明遠）'),
            el(
              'p',
              { className: 'card-fact' },
              '開庭前先檢視 4 張常駐基礎卷宗（保證零卡關），再從 6 張王牌戰術卡挑 3 張帶上場。在交互詰問中按下「等等！」威懾追問細節，抓出矛盾句後打開「卷宗袋」舉證喊出「異議！」推向己方「民意天平」。注意：亂舉無關證據會扣除「公信力血條」，歸零立即論點崩盤（F 級）！結辯結束時天平佔優（≥ +4）且血條 > 0 即勝訴！',
            ),
          ]),
          el('div', { className: 'dossier-card' }, [
            el('div', { className: 'card-title' }, '二、扮演第三方裁判（審判長 陳衡正）'),
            el(
              'p',
              { className: 'card-fact' },
              '審判長不猜測作者政治立場！你須挑選 3 項「審理基準工具」上庭，即時拍槌裁定兩造「異議成立／駁回」、揪出稻草人與錯誤二分法等謬誤、並要求雙方限期補證。引擎會在「審理記帳本」自動紀錄你採認的各方爭點，最後第四幕無論判綠勝、藍勝或雙向折衷，只要判決主文與理由與你自己的記帳本一致，即獲「程序 40 + 謬誤 30 + 自洽 30」高分通關！',
            ),
          ]),
          el('div', { className: 'dossier-card' }, [
            el('div', { className: 'card-title' }, '三、三視角全通關獎勵'),
            el(
              'p',
              { className: 'card-fact' },
              '於同一案件中以「偏綠方、偏藍方、審判長」三種角色皆達 B 級以上通關，即可解鎖完整〈多視角議題復盤報告〉，看清雙方最堅實的實證基礎與最容易忽略的盲點！',
            ),
          ]),
        ]),
      ]),
    ]);
    document.body.appendChild(howToModal);
  };

  const scaleSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  scaleSvg.setAttribute('viewBox', '0 0 64 64');
  scaleSvg.setAttribute('width', '38');
  scaleSvg.setAttribute('height', '38');
  scaleSvg.setAttribute('fill', 'none');
  scaleSvg.setAttribute('stroke', 'currentColor');
  scaleSvg.setAttribute('stroke-width', '3');
  scaleSvg.setAttribute('stroke-linecap', 'round');
  scaleSvg.setAttribute('stroke-linejoin', 'round');
  scaleSvg.innerHTML =
    '<path d="M32 10v42"/><path d="M18 52h28"/><path d="M12 20h40"/><path d="M12 20l-6 14h12l-6-14z"/><path d="M52 20l-6 14h12l-6-14z"/>';

  const emblem = el('div', { className: 'title-emblem' });
  emblem.appendChild(scaleSvg);

  const screen = el('main', { className: 'title-screen' }, [
    el('div', { className: 'title-backdrop' }),
    el('div', { className: 'title-vignette' }),
    el('section', { className: 'title-card' }, [
      el(
        'div',
        {
          style: 'display:flex; justify-content:flex-end; margin-bottom:6px;',
        },
        [createAudioControls(soundEngine)],
      ),
      emblem,
      el('div', { className: 'title-kicker' }, 'FORMOSA TURNABOUT ・ 台灣公共議題辯論法庭'),
      el('h1', { className: 'title-main' }, '島嶼逆轉：思辨法庭'),
      el(
        'p',
        { className: 'title-sub' },
        '當台灣最核心的文化、經濟、憲政、國防與民生爭議搬上審判庭——你選擇站在偏綠思維、偏藍思維，還是化身獨立審判長拍槌裁決？',
      ),
      el('div', { className: 'title-trio-preview' }, [
        el('div', { className: 'trio-chip is-green' }, [
          el('strong', {}, '偏綠思維・林青嵐'),
          el('span', {}, '本土主體・民主審議・素養平權，用「等等！」與「異議！」逆轉天平'),
        ]),
        el('div', { className: 'trio-chip is-blue' }, [
          el('strong', {}, '偏藍思維・周明遠'),
          el('span', {}, '憲政傳承・文化脈絡・現場公平，拆解紙面理想與教室現實落差'),
        ]),
        el('div', { className: 'trio-chip is-judge' }, [
          el('strong', {}, '審判長・陳衡正'),
          el('span', {}, '不預設立場！憑審理記帳本揪出謬誤、維持程序並撰寫自洽判決書'),
        ]),
      ]),
      el('div', { className: 'title-actions' }, [
        el(
          'button',
          {
            id: 'btn-start-game',
            type: 'button',
            className: 'btn btn-primary btn-hero',
            onClick: () => {
              soundEngine.unlock();
              soundEngine.playGavel();
              props.onStart();
            },
          },
          '進入市民思辨法庭 ▶',
        ),
        el(
          'button',
          {
            id: 'btn-how-to-play',
            type: 'button',
            className: 'btn btn-secondary',
            onClick: openHowTo,
          },
          '勝負規則與玩法說明',
        ),
      ]),
    ]),
  ]);

  container.appendChild(screen);
}
