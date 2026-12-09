import {
  calculateDebaterResult,
  calculateJudgeConsistency,
  calculateJudgeResult,
  clampHp,
  clampScale,
  MAX_HP,
} from '../engine/scoring';
import { soundEngine } from '../engine/soundEngine';
import type {
  CaseDefinition,
  ChoiceOption,
  CrossExamScene,
  DialogueLine,
  EvidenceCard,
  JudgeDilemmaScene,
  JudgeOption,
  JudgeVerdictScene,
  MatchResult,
  PlayableRole,
  RulingLedger,
  ShoutType,
} from '../engine/types';
import { createAudioControls, el } from './dom';
import { openEvidenceDrawer } from './EvidenceDrawer';

export interface CourtroomStageProps {
  caseDef: CaseDefinition;
  role: PlayableRole;
  selectedAceIds: string[];
  onExitToRoles: () => void;
  onFinish: (result: MatchResult) => void;
}

const SHOUT_TEXT: Record<ShoutType, string> = {
  holdit: '等等！',
  objection: '異議！',
  takethat: '看招！',
  sustained: '異議成立！',
  overruled: '異議駁回！',
  order: '肅靜！',
};

function getSpeakerDisplay(line: DialogueLine): { label: string; cls: string } {
  if (line.speakerLabel) {
    const clsMap = {
      green: 'speaker-green',
      blue: 'speaker-blue',
      judge: 'speaker-judge',
      audience: 'speaker-audience',
      narrator: 'speaker-narrator',
    };
    return { label: line.speakerLabel, cls: clsMap[line.speaker] };
  }
  switch (line.speaker) {
    case 'green':
      return { label: '林青嵐（偏綠思維辯士）', cls: 'speaker-green' };
    case 'blue':
      return { label: '周明遠（偏藍思維辯士）', cls: 'speaker-blue' };
    case 'judge':
      return { label: '陳衡正（審判長）', cls: 'speaker-judge' };
    case 'audience':
      return { label: '旁聽席・學生與家長代表', cls: 'speaker-audience' };
    default:
      return { label: '公民思辨法庭紀錄', cls: 'speaker-narrator' };
  }
}

function getArtworkPath(line: DialogueLine): string {
  if (line.pose === 'wide' || line.speaker === 'audience' || line.speaker === 'narrator') {
    return './assets/bg_courtroom_wide.jpg';
  }
  if (line.speaker === 'green') {
    const p = line.pose === 'object' || line.pose === 'sweat' ? line.pose : 'normal';
    return `./assets/char_green_${p}.jpg`;
  }
  if (line.speaker === 'blue') {
    const p = line.pose === 'object' || line.pose === 'sweat' ? line.pose : 'normal';
    return `./assets/char_blue_${p}.jpg`;
  }
  const p = line.pose === 'gavel' || line.pose === 'shock' ? line.pose : 'normal';
  return `./assets/char_judge_${p}.jpg`;
}

export function renderCourtroomStage(
  container: HTMLElement,
  props: CourtroomStageProps,
): () => void {
  container.innerHTML = '';

  const script = props.caseDef.roleScripts[props.role];
  const acePool = props.caseDef.acePools[props.role];

  let currentSceneId = script.startSceneId;
  let hp = MAX_HP;
  let scale = 0;
  let procedureScore = 0;
  let fallacyScore = 0;
  const highlights: string[] = [];
  const ledger: RulingLedger = {
    entries: [],
    greenWeight: 0,
    blueWeight: 0,
    neutralWeight: 0,
  };

  // Playback state inside current scene
  let lineQueue: DialogueLine[] = [];
  let queueIndex = 0;
  let onQueueComplete: (() => void) | null = null;
  let crossExamPhase: 'intro' | 'statements' | 'followup' | null = null;
  let stmtIndex = 0;
  const pressedStmtIds = new Set<string>();
  let usedAceCardIds = new Set<string>();
  let showingOverlay: 'none' | 'choice' | 'followup' | 'judge_dilemma' | 'judge_verdict' = 'none';

  // Typewriter timers
  let typingTimer: number | null = null;
  let shoutTimer: number | null = null;
  let shakeTimer: number | null = null;
  let flashTimer: number | null = null;
  let isTyping = false;
  let fullLineText = '';
  let closeDrawerFn: (() => void) | null = null;
  let ledgerModalEl: HTMLElement | null = null;

  // Build static shell DOM once
  const actPill = el('span', { className: 'act-pill', id: 'hud-act-pill' }, '第一幕');
  const hpBar = el('div', { className: 'hp-bar', id: 'hud-hp-bar' });
  const hudCenter = el('div', { className: 'hud-center', id: 'hud-center' });

  const openLedgerModal = () => {
    soundEngine.playUiClick();
    if (ledgerModalEl) ledgerModalEl.remove();
    ledgerModalEl = el('div', { className: 'modal-backdrop', id: 'modal-ledger' }, [
      el('div', { className: 'modal-panel' }, [
        el('div', { className: 'modal-header' }, [
          el('h2', {}, '審理記帳本（場上已採認爭點）'),
          el(
            'button',
            {
              id: 'btn-close-ledger',
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              style: 'color:#1e1915; border-color:#bfa988;',
              onClick: () => {
                ledgerModalEl?.remove();
                ledgerModalEl = null;
              },
            },
            '關閉 ✕',
          ),
        ]),
        el('div', { className: 'ledger-summary-pills', style: 'margin-bottom: 14px;' }, [
          el('span', { className: 'ledger-pill green' }, `採認綠方比重：${ledger.greenWeight}`),
          el('span', { className: 'ledger-pill blue' }, `採認藍方比重：${ledger.blueWeight}`),
          el('span', { className: 'ledger-pill neutral' }, `中立程序裁定：${ledger.neutralWeight}`),
        ]),
        ledger.entries.length > 0
          ? el(
              'div',
              { className: 'card-stack' },
              ledger.entries.map((e) =>
                el('div', { className: 'dossier-card' }, [
                  el('div', { className: 'card-title' }, `第 ${e.act} 幕（${e.side === 'green' ? '綠方採認' : e.side === 'blue' ? '藍方採認' : '中立裁量'}）`),
                  el('p', { className: 'card-fact' }, e.summary),
                ]),
              ),
            )
          : el('p', {}, '目前尚未累計裁決條目，隨著雙方交鋒拍槌後將自動登錄於此！'),
      ]),
    ]);
    document.body.appendChild(ledgerModalEl);
  };

  const evidenceBtn = el(
    'button',
    {
      id: 'btn-hud-evidence',
      type: 'button',
      className: 'btn btn-secondary btn-sm',
      onClick: () => {
        soundEngine.playUiClick();
        closeDrawerFn = openEvidenceDrawer({
          caseDef: props.caseDef,
          role: props.role,
          selectedAceIds: props.selectedAceIds,
          presentMode: false,
          onClose: () => {
            closeDrawerFn = null;
          },
        });
      },
    },
    '卷宗袋 [E]',
  );

  const ledgerBtn =
    props.role === 'judge'
      ? el(
          'button',
          {
            id: 'btn-open-ledger',
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            onClick: openLedgerModal,
          },
          '記帳本 (0)',
        )
      : false;

  const hud = el('header', { className: 'court-hud' }, [
    el('div', { className: 'hud-left' }, [actPill, hpBar]),
    hudCenter,
    el('div', { className: 'hud-right' }, [
      ledgerBtn,
      evidenceBtn,
      createAudioControls(soundEngine),
      el(
        'button',
        {
          id: 'btn-exit-trial',
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          onClick: () => {
            soundEngine.stopBgm();
            soundEngine.playUiClick();
            cleanup();
            props.onExitToRoles();
          },
        },
        '離庭',
      ),
    ]),
  ]);

  const stageImg = el('img', {
    className: 'stage-art-img',
    id: 'stage-art-img',
    src: './assets/bg_courtroom_wide.jpg',
    alt: '公民思辨法庭現場',
  });
  const flashOverlay = el('div', { className: 'stage-flash-overlay' });
  const shoutHost = el('div');
  const testimonyHost = el('div');
  const overlayHost = el('div');

  const speakerPill = el('span', { className: 'speaker-pill speaker-judge', id: 'dialogue-speaker' }, '');
  const dialogueTextEl = el('p', { className: 'dialogue-text', id: 'dialogue-text' }, '');
  const dialogueHintEl = el('div', { className: 'dialogue-hint', id: 'dialogue-hint' }, '點擊或按 [Space / Enter] 繼續 ▼');
  const ceBarHost = el('div');

  const dialogueBox = el(
    'div',
    {
      className: 'dialogue-box',
      id: 'dialogue-box',
      onClick: () => handleAdvanceDialogue(),
    },
    [
      el('div', { className: 'dialogue-header' }, [speakerPill]),
      dialogueTextEl,
      dialogueHintEl,
    ],
  );

  const dialogueDock = el('div', { className: 'dialogue-dock', id: 'dialogue-dock' }, [ceBarHost, dialogueBox]);

  const viewport = el('section', { className: 'stage-viewport', id: 'stage-viewport' }, [
    el('div', { className: 'stage-art-layer' }, [stageImg]),
    flashOverlay,
    shoutHost,
    testimonyHost,
    dialogueDock,
    overlayHost,
  ]);

  const shell = el('main', { className: 'court-shell' }, [hud, viewport]);
  container.appendChild(shell);

  function stopTyping(): void {
    if (typingTimer !== null) {
      window.clearInterval(typingTimer);
      typingTimer = null;
    }
    isTyping = false;
  }

  function finishMatchImmediately(chosenVerdict?: 'green' | 'blue' | 'compromise', chosenReasons?: { id: string }[]): void {
    cleanup();
    if (props.role === 'judge') {
      const verdictScene = script.scenes[currentSceneId] as JudgeVerdictScene | undefined;
      const reasonObjs =
        chosenReasons && verdictScene?.type === 'judge_verdict'
          ? chosenReasons
              .map((r) => verdictScene.reasonChoices.find((rc) => rc.id === r.id))
              .filter((x): x is NonNullable<typeof x> => Boolean(x))
          : [];
      const consistency =
        hp <= 0
          ? { consistencyScore: 0, feedback: '審判長公信力歸零被迫退場，未進入最終判決說理。' }
          : calculateJudgeConsistency(ledger, chosenVerdict ?? 'compromise', reasonObjs);

      const res = calculateJudgeResult(
        props.caseDef.id,
        procedureScore,
        fallacyScore,
        consistency.consistencyScore,
        consistency.feedback,
        chosenVerdict ?? 'compromise',
        hp,
        highlights,
      );
      props.onFinish(res);
    } else {
      const res = calculateDebaterResult(props.caseDef.id, props.role, scale, hp, highlights);
      props.onFinish(res);
    }
  }

  function updateHud(): void {
    const scene = script.scenes[currentSceneId];
    if (scene) {
      actPill.textContent = scene.actTitle;
    }

    hpBar.innerHTML = '';
    hpBar.appendChild(el('span', { className: 'hp-label' }, '公信力'));
    for (let i = 0; i < MAX_HP; i += 1) {
      hpBar.appendChild(
        el('span', { className: `hp-seal ${i < hp ? 'active' : 'lost'}` }, i < hp ? '⚖' : '✕'),
      );
    }

    hudCenter.innerHTML = '';
    if (props.role === 'judge') {
      if (ledgerBtn) {
        ledgerBtn.textContent = `記帳本 (${ledger.entries.length})`;
      }
      hudCenter.appendChild(
        el('div', { className: 'judge-meter-row', id: 'hud-judge-stats' }, [
          el('span', { className: 'judge-stat-chip' }, `程序裁定：${Math.min(40, procedureScore)} / 40`),
          el('span', { className: 'judge-stat-chip' }, `謬誤識破：${Math.min(30, fallacyScore)} / 30`),
          el(
            'span',
            { className: 'judge-stat-chip' },
            `記帳天平：綠 ${ledger.greenWeight} ・ 藍 ${ledger.blueWeight}`,
          ),
        ]),
      );
    } else {
      const pct = ((clampScale(scale) + 50) / 100) * 100;
      const statusText =
        scale > 0
          ? `綠方領先 +${scale}`
          : scale < 0
            ? `藍方領先 +${Math.abs(scale)}`
            : '民意中立 (0)';

      hudCenter.append(
        el('div', { className: 'scale-header' }, [
          el('span', { style: 'color: #7eb3ff;' }, '◀ 藍方 (-50)'),
          el('span', { id: 'hud-scale-status', style: 'color: var(--judge-gold-bright);' }, statusText),
          el('span', { style: 'color: #6ee7b7;' }, '綠方 (+50) ▶'),
        ]),
        el('div', { className: 'scale-track' }, [
          el('div', { className: 'scale-center-tick' }),
          el('div', { className: 'scale-needle', style: `left: ${pct}%;` }),
        ]),
      );
    }
  }

  function triggerLineEffects(line: DialogueLine): void {
    if (line.shout) {
      if (shoutTimer) window.clearTimeout(shoutTimer);
      shoutHost.innerHTML = '';
      shoutHost.appendChild(
        el('div', { className: 'shout-overlay' }, [
          el('div', { className: `shout-banner shout-${line.shout}` }, SHOUT_TEXT[line.shout]),
        ]),
      );
      soundEngine.playShoutHit(line.shout);
      shoutTimer = window.setTimeout(() => {
        shoutHost.innerHTML = '';
      }, 950);
    }

    if (line.sfx === 'gavel') soundEngine.playGavel();
    else if (line.sfx === 'slam') soundEngine.playDeskSlam();
    else if (line.sfx === 'objection' && !line.shout) soundEngine.playShoutHit('objection');
    else if (line.sfx === 'damage') soundEngine.playHpDamage();
    else if (line.sfx === 'scale_up') soundEngine.playScaleShift(true);
    else if (line.sfx === 'scale_down') soundEngine.playScaleShift(false);

    if (line.shake) {
      if (shakeTimer) window.clearTimeout(shakeTimer);
      viewport.classList.remove('is-shaking');
      void viewport.offsetWidth;
      viewport.classList.add('is-shaking');
      shakeTimer = window.setTimeout(() => viewport.classList.remove('is-shaking'), 380);
    }

    if (line.flash) {
      if (flashTimer) window.clearTimeout(flashTimer);
      flashOverlay.classList.remove('active');
      void flashOverlay.offsetWidth;
      flashOverlay.classList.add('active');
      flashTimer = window.setTimeout(() => flashOverlay.classList.remove('active'), 360);
    }
  }

  function displayDialogueLine(line: DialogueLine, hintText = '點擊或按 [Space / Enter] 繼續 ▼'): void {
    stopTyping();
    const { label, cls } = getSpeakerDisplay(line);
    speakerPill.textContent = label;
    speakerPill.className = `speaker-pill ${cls}`;
    stageImg.src = getArtworkPath(line);
    stageImg.alt = label;
    dialogueHintEl.textContent = hintText;

    triggerLineEffects(line);

    fullLineText = line.text;
    dialogueTextEl.textContent = '';
    let idx = 0;
    isTyping = true;

    typingTimer = window.setInterval(() => {
      idx += 1;
      dialogueTextEl.textContent = fullLineText.slice(0, idx);
      if (idx % 3 === 1) {
        soundEngine.playTypewriterBlip(line.speaker);
      }
      if (idx >= fullLineText.length) {
        stopTyping();
      }
    }, 18);
  }

  function playLineSequence(lines: DialogueLine[], onDone: () => void): void {
    lineQueue = lines;
    queueIndex = 0;
    onQueueComplete = onDone;
    if (lines.length === 0) {
      onDone();
      return;
    }
    displayDialogueLine(lines[0]);
  }

  function handleAdvanceDialogue(): void {
    if (showingOverlay !== 'none') return;

    if (isTyping) {
      stopTyping();
      dialogueTextEl.textContent = fullLineText;
      return;
    }

    const scene = script.scenes[currentSceneId];
    if (scene?.type === 'cross_exam' && crossExamPhase === 'statements' && lineQueue.length === 0) {
      // Clicking dialogue box during testimony cycles nicely to next statement
      stmtIndex = (stmtIndex + 1) % scene.statements.length;
      soundEngine.playUiClick();
      renderCrossExamStatement(scene);
      return;
    }

    if (lineQueue.length > 0) {
      queueIndex += 1;
      if (queueIndex < lineQueue.length) {
        soundEngine.playUiClick();
        displayDialogueLine(lineQueue[queueIndex]);
      } else {
        const done = onQueueComplete;
        lineQueue = [];
        onQueueComplete = null;
        done?.();
      }
    }
  }

  function goToScene(nextId: string): void {
    if (hp <= 0) {
      finishMatchImmediately();
      return;
    }
    if (nextId === '__VERDICT__') {
      finishMatchImmediately();
      return;
    }
    currentSceneId = nextId;
    enterCurrentScene();
  }

  function renderCrossExamStatement(scene: CrossExamScene): void {
    crossExamPhase = 'statements';
    lineQueue = [];
    onQueueComplete = null;
    const stmt = scene.statements[stmtIndex];

    // Testimony top ribbon
    testimonyHost.innerHTML = '';
    testimonyHost.appendChild(
      el('div', { className: 'testimony-ribbon' }, [
        el('span', { className: 'testimony-title' }, scene.testimonyTitle),
        el(
          'div',
          { className: 'stmt-dots' },
          scene.statements.map((s, idx) =>
            el(
              'button',
              {
                type: 'button',
                className: `stmt-dot ${idx === stmtIndex ? 'current' : ''} ${pressedStmtIds.has(s.id) ? 'pressed' : ''}`,
                title: s.indexLabel,
                onClick: () => {
                  soundEngine.playUiClick();
                  stmtIndex = idx;
                  renderCrossExamStatement(scene);
                },
              },
              String(idx + 1),
            ),
          ),
        ),
      ]),
    );

    // Cross-Exam action bar
    ceBarHost.innerHTML = '';
    ceBarHost.appendChild(
      el('div', { className: 'ce-action-bar' }, [
        el('div', { className: 'ce-action-group' }, [
          el(
            'button',
            {
              id: 'btn-prev-stmt',
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              onClick: () => {
                soundEngine.playUiClick();
                stmtIndex = (stmtIndex - 1 + scene.statements.length) % scene.statements.length;
                renderCrossExamStatement(scene);
              },
            },
            '◀ 上一句',
          ),
          el(
            'button',
            {
              id: 'btn-next-stmt',
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              onClick: () => {
                soundEngine.playUiClick();
                stmtIndex = (stmtIndex + 1) % scene.statements.length;
                renderCrossExamStatement(scene);
              },
            },
            '下一句 ▶',
          ),
        ]),
        el('div', { className: 'ce-action-group' }, [
          el(
            'button',
            {
              id: 'btn-press',
              type: 'button',
              className: 'btn btn-blue btn-sm',
              onClick: () => handlePressStatement(scene),
            },
            '等等！(威懾追問)',
          ),
          el(
            'button',
            {
              id: 'btn-open-evidence',
              type: 'button',
              className: 'btn btn-vermilion btn-sm',
              onClick: () => handleOpenPresentDrawer(scene),
            },
            '異議！(出示證據)',
          ),
        ]),
      ]),
    );

    displayDialogueLine(
      {
        speaker: stmt.speaker,
        pose: stmt.pose,
        text: `【${stmt.indexLabel}】${stmt.text}`,
      },
      '使用「等等！」追問細節，或點擊「異議！」出示卷宗拆穿矛盾',
    );
  }

  function handlePressStatement(scene: CrossExamScene): void {
    const stmt = scene.statements[stmtIndex];
    const firstPress = !pressedStmtIds.has(stmt.id);
    pressedStmtIds.add(stmt.id);

    if (firstPress && stmt.pressBonusScale) {
      scale = clampScale(scale + stmt.pressBonusScale);
      updateHud();
    }

    ceBarHost.innerHTML = '';
    crossExamPhase = 'intro'; // temporarily lock carousel while playing press dialogue
    playLineSequence(stmt.pressLines, () => {
      renderCrossExamStatement(scene);
    });
  }

  function handleOpenPresentDrawer(scene: CrossExamScene): void {
    soundEngine.playUiClick();
    closeDrawerFn = openEvidenceDrawer({
      caseDef: props.caseDef,
      role: props.role,
      selectedAceIds: props.selectedAceIds,
      presentMode: true,
      onClose: () => {
        closeDrawerFn = null;
      },
      onPresentCard: (card: EvidenceCard) => {
        closeDrawerFn = null;
        evaluatePresentedCard(scene, card);
      },
    });
  }

  function evaluatePresentedCard(scene: CrossExamScene, card: EvidenceCard): void {
    const stmt = scene.statements[stmtIndex];
    ceBarHost.innerHTML = '';

    const hitAce = stmt.isContradiction && (stmt.validAceCardIds?.includes(card.id) ?? false);
    const hitBase = stmt.isContradiction && (stmt.validBaseCardIds?.includes(card.id) ?? false);

    if (hitAce) {
      usedAceCardIds.add(card.id);
      scale = clampScale(scale + (stmt.aceScaleDelta ?? 16));
      if (stmt.aceHpRecover) {
        hp = clampHp(hp + stmt.aceHpRecover);
      }
      if (stmt.highlightNote) highlights.push(stmt.highlightNote);
      updateHud();

      testimonyHost.innerHTML = '';
      crossExamPhase = 'intro';
      playLineSequence(stmt.aceSuccessLines ?? stmt.successLines ?? [], () => {
        maybeShowAceFollowup(scene);
      });
      return;
    }

    if (hitBase) {
      scale = clampScale(scale + (stmt.baseScaleDelta ?? 10));
      if (stmt.highlightNote) highlights.push(stmt.highlightNote);
      updateHud();

      testimonyHost.innerHTML = '';
      crossExamPhase = 'intro';
      playLineSequence(stmt.successLines ?? [], () => {
        maybeShowAceFollowup(scene);
      });
      return;
    }

    // Wrong statement or wrong evidence!
    hp = clampHp(hp - 1);
    highlights.push(`誤舉《${card.title}》於「${stmt.indexLabel}」，遭裁判警告扣除 1 格公信力。`);
    updateHud();

    crossExamPhase = 'intro';
    playLineSequence(scene.wrongEvidenceLines, () => {
      if (hp <= 0) {
        finishMatchImmediately();
      } else {
        renderCrossExamStatement(scene);
      }
    });
  }

  function maybeShowAceFollowup(scene: CrossExamScene): void {
    const cfg = scene.aceFollowupPrompt;
    if (!cfg) {
      goToScene(scene.nextSceneId);
      return;
    }
    const availableOpts = cfg.options.filter(
      (opt) => props.selectedAceIds.includes(opt.cardId) && !usedAceCardIds.has(opt.cardId),
    );
    if (availableOpts.length === 0) {
      goToScene(scene.nextSceneId);
      return;
    }

    showingOverlay = 'followup';
    overlayHost.innerHTML = '';
    const card = el('div', { className: 'decision-card' }, [
      el('div', { className: 'decision-kicker' }, '★ 乘勝追擊！王牌戰術卡連擊時刻'),
      el('h3', { className: 'decision-title' }, cfg.prompt),
      el('div', { className: 'option-list' }, [
        ...availableOpts.map((opt) =>
          el(
            'button',
            {
              id: `btn-followup-${opt.cardId}`,
              type: 'button',
              className: 'option-btn is-ace-unlocked',
              onClick: () => {
                usedAceCardIds.add(opt.cardId);
                showingOverlay = 'none';
                overlayHost.innerHTML = '';
                scale = clampScale(scale + opt.scaleDelta);
                if (opt.hpRecover) hp = clampHp(hp + opt.hpRecover);
                highlights.push(opt.highlightNote);
                updateHud();
                playLineSequence(opt.responseLines, () => {
                  goToScene(scene.nextSceneId);
                });
              },
            },
            [el('strong', {}, opt.label), el('span', {}, opt.sublabel)],
          ),
        ),
        el(
          'button',
          {
            id: 'btn-followup-skip',
            type: 'button',
            className: 'option-btn',
            onClick: () => {
              showingOverlay = 'none';
              overlayHost.innerHTML = '';
              playLineSequence(cfg.skipLines, () => {
                goToScene(scene.nextSceneId);
              });
            },
          },
          [el('strong', {}, cfg.skipLabel), el('span', {}, '直接進入下一階段')],
        ),
      ]),
    ]);
    overlayHost.appendChild(el('div', { className: 'decision-overlay' }, [card]));
  }

  function showChoiceOverlay(options: ChoiceOption[], promptText: string, contextLine: DialogueLine): void {
    showingOverlay = 'choice';
    overlayHost.innerHTML = '';
    const ctxSpeaker = getSpeakerDisplay(contextLine).label;
    const card = el('div', { className: 'decision-card' }, [
      el('div', { className: 'decision-kicker' }, '戰略攻防抉擇'),
      el('h3', { className: 'decision-title' }, promptText),
      el('div', { className: 'decision-context' }, [
        el('strong', { style: 'color: var(--judge-gold-bright); margin-right: 6px;' }, `${ctxSpeaker}：`),
        contextLine.text,
      ]),
      el(
        'div',
        { className: 'option-list' },
        options.map((opt) => {
          const reqCard = opt.requiredCardId
            ? acePool.find((c) => c.id === opt.requiredCardId)
            : undefined;
          const isUnlocked = !opt.requiredCardId || props.selectedAceIds.includes(opt.requiredCardId);
          return el(
            'button',
            {
              id: `btn-choice-${opt.id}`,
              type: 'button',
              disabled: !isUnlocked,
              className: `option-btn ${!isUnlocked ? 'is-locked' : opt.requiredCardId ? 'is-ace-unlocked' : ''}`,
              onClick: () => {
                if (!isUnlocked) return;
                showingOverlay = 'none';
                overlayHost.innerHTML = '';
                scale = clampScale(scale + opt.scaleDelta);
                hp = clampHp(hp + opt.hpDelta + (opt.hpRecover ?? 0));
                if (opt.highlightNote) highlights.push(opt.highlightNote);
                updateHud();
                playLineSequence(opt.responseLines, () => {
                  goToScene(opt.nextSceneId);
                });
              },
            },
            [
              el('strong', {}, opt.label),
              el(
                'span',
                {},
                isUnlocked
                  ? opt.sublabel ?? ''
                  : `未於戰前攜帶《${reqCard?.title ?? opt.requiredCardId}》而鎖定`,
              ),
            ],
          );
        }),
      ),
    ]);
    overlayHost.appendChild(el('div', { className: 'decision-overlay' }, [card]));
  }

  function showJudgeDilemmaOverlay(scene: JudgeDilemmaScene): void {
    showingOverlay = 'judge_dilemma';
    overlayHost.innerHTML = '';

    const typeLabel =
      scene.dilemmaType === 'objection_ruling'
        ? '異議裁決時刻'
        : scene.dilemmaType === 'fallacy_spot'
          ? '邏輯謬誤識破'
          : '程序補證要求';

    const card = el('div', { className: 'decision-card' }, [
      el('div', { className: 'decision-kicker' }, `⚖ ${typeLabel} ・ ${scene.dilemmaTitle}`),
      el('h3', { className: 'decision-title' }, scene.prompt),
      el(
        'div',
        { className: 'option-list' },
        scene.options.map((opt: JudgeOption) => {
          const reqTool = opt.requiredToolId
            ? acePool.find((c) => c.id === opt.requiredToolId)
            : undefined;
          const isUnlocked = !opt.requiredToolId || props.selectedAceIds.includes(opt.requiredToolId);

          return el(
            'button',
            {
              id: `btn-judge-opt-${opt.id}`,
              type: 'button',
              disabled: !isUnlocked,
              className: `option-btn ${!isUnlocked ? 'is-locked' : opt.requiredToolId ? 'is-ace-unlocked' : ''}`,
              onClick: () => {
                if (!isUnlocked) return;
                showingOverlay = 'none';
                overlayHost.innerHTML = '';
                procedureScore += opt.procedureDelta;
                fallacyScore += opt.fallacyDelta;
                hp = clampHp(hp + opt.hpDelta);
                if (opt.highlightNote) highlights.push(opt.highlightNote);
                if (opt.ledgerEntry) {
                  ledger.entries.push({ act: scene.act, ...opt.ledgerEntry });
                  if (opt.ledgerEntry.side === 'green') ledger.greenWeight += opt.ledgerEntry.weight;
                  else if (opt.ledgerEntry.side === 'blue') ledger.blueWeight += opt.ledgerEntry.weight;
                  else ledger.neutralWeight += opt.ledgerEntry.weight;
                }
                updateHud();
                playLineSequence(opt.responseLines, () => {
                  goToScene(scene.nextSceneId);
                });
              },
            },
            [
              el('strong', {}, opt.label),
              el(
                'span',
                {},
                isUnlocked
                  ? opt.sublabel
                  : `未於戰前攜帶審理工具《${reqTool?.title ?? opt.requiredToolId}》而鎖定`,
              ),
            ],
          );
        }),
      ),
    ]);
    overlayHost.appendChild(el('div', { className: 'decision-overlay' }, [card]));
  }

  function showJudgeVerdictComposer(scene: JudgeVerdictScene): void {
    showingOverlay = 'judge_verdict';
    overlayHost.innerHTML = '';

    let selectedVerdict: 'green' | 'blue' | 'compromise' | null = null;
    const selectedReasons = new Set<string>();

    const submitBtn = el(
      'button',
      {
        id: 'btn-submit-verdict',
        type: 'button',
        className: 'btn btn-primary',
        style: 'width: 100%; margin-top: 12px;',
        disabled: true,
        onClick: () => {
          if (!selectedVerdict || selectedReasons.size !== 2) return;
          soundEngine.playGavel();
          showingOverlay = 'none';
          overlayHost.innerHTML = '';
          finishMatchImmediately(
            selectedVerdict,
            Array.from(selectedReasons).map((id) => ({ id })),
          );
        },
      },
      '請選擇 1 項判決主文與 2 項說理依據',
    );

    const syncSubmit = () => {
      const ready = selectedVerdict !== null && selectedReasons.size === 2;
      submitBtn.disabled = !ready;
      submitBtn.textContent = ready
        ? '⚖ 落槌宣判！提交最終判決書 ▶'
        : `尚需選擇：${selectedVerdict ? '' : '主文 '}${selectedReasons.size < 2 ? `理由(${selectedReasons.size}/2)` : ''}`;
    };

    const verdictButtons = new Map<string, HTMLButtonElement>();
    const reasonChecks = new Map<string, HTMLElement>();

    const composer = el('div', { className: 'decision-card', style: 'max-width: 960px;' }, [
      el('div', { className: 'decision-kicker' }, '第四幕・終局說理判決書'),
      el('h3', { className: 'decision-title' }, '依據你自己的《審理記帳本》，撰寫並宣判最終判決書'),
      el('div', { className: 'verdict-composer-grid' }, [
        el('div', { className: 'ledger-box' }, [
          el('h3', {}, '你的審理記帳本累積紀錄'),
          el('div', { className: 'ledger-summary-pills' }, [
            el('span', { className: 'ledger-pill green' }, `綠方採認權重：${ledger.greenWeight}`),
            el('span', { className: 'ledger-pill blue' }, `藍方採認權重：${ledger.blueWeight}`),
            el('span', { className: 'ledger-pill neutral' }, `中立程序：${ledger.neutralWeight}`),
          ]),
          el(
            'ul',
            { className: 'ledger-items' },
            ledger.entries.map((e) => el('li', {}, e.summary)),
          ),
        ]),
        el('div', { className: 'card-stack' }, [
          el('div', { style: 'font-size:0.86rem; font-weight:700; color:var(--judge-gold-bright);' }, '步驟一：選擇判決主文方向（三選一，須與記帳本自洽）'),
          ...scene.verdictChoices.map((vc) => {
            const btn = el(
              'button',
              {
                id: `btn-verdict-${vc.id}`,
                type: 'button',
                className: 'option-btn',
                onClick: () => {
                  soundEngine.playUiClick();
                  selectedVerdict = vc.id;
                  for (const [id, b] of verdictButtons.entries()) {
                    b.classList.toggle('is-ace-unlocked', id === vc.id);
                  }
                  syncSubmit();
                },
              },
              [el('strong', {}, vc.label), el('span', {}, vc.description)],
            );
            verdictButtons.set(vc.id, btn);
            return btn;
          }),
          el('div', { style: 'font-size:0.86rem; font-weight:700; color:var(--judge-gold-bright); margin-top:8px;' }, '步驟二：勾選 2 項核心判決理由'),
          ...scene.reasonChoices.map((rc) => {
            const isUnlocked = !rc.requiredToolId || props.selectedAceIds.includes(rc.requiredToolId);
            const item = el(
              'button',
              {
                id: `btn-reason-${rc.id}`,
                type: 'button',
                disabled: !isUnlocked,
                className: `reason-checkbox-item ${!isUnlocked ? 'is-locked' : ''}`,
                onClick: () => {
                  if (!isUnlocked) return;
                  soundEngine.playUiClick();
                  if (selectedReasons.has(rc.id)) {
                    selectedReasons.delete(rc.id);
                  } else if (selectedReasons.size < 2) {
                    selectedReasons.add(rc.id);
                  }
                  for (const [id, elem] of reasonChecks.entries()) {
                    const checked = selectedReasons.has(id);
                    elem.classList.toggle('is-checked', checked);
                    if (elem.firstElementChild) {
                      elem.firstElementChild.textContent = checked ? '☑' : '□';
                    }
                  }
                  syncSubmit();
                },
              },
              [
                el('span', { style: 'font-weight:700;' }, isUnlocked ? '□' : '🔒'),
                el('span', {}, isUnlocked ? rc.label : `${rc.label}（未攜帶《憲政與教育權平衡原則》工具而鎖定）`),
              ],
            );
            reasonChecks.set(rc.id, item);
            return item;
          }),
          submitBtn,
        ]),
      ]),
    ]);

    overlayHost.appendChild(el('div', { className: 'decision-overlay' }, [composer]));
  }

  function enterCurrentScene(): void {
    const scene = script.scenes[currentSceneId];
    if (!scene) {
      finishMatchImmediately();
      return;
    }

    showingOverlay = 'none';
    overlayHost.innerHTML = '';
    testimonyHost.innerHTML = '';
    ceBarHost.innerHTML = '';
    updateHud();
    soundEngine.startBgm(scene.bgmMood);

    if (scene.type === 'dialogue') {
      playLineSequence(scene.lines, () => {
        goToScene(scene.nextSceneId);
      });
    } else if (scene.type === 'choice') {
      displayDialogueLine(scene.contextLine, '請於下方抉擇視窗做出判斷');
      showChoiceOverlay(scene.options, scene.prompt, scene.contextLine);
    } else if (scene.type === 'cross_exam') {
      stmtIndex = 0;
      crossExamPhase = 'intro';
      if (scene.introLines && scene.introLines.length > 0) {
        playLineSequence(scene.introLines, () => {
          renderCrossExamStatement(scene);
        });
      } else {
        renderCrossExamStatement(scene);
      }
    } else if (scene.type === 'judge_dilemma') {
      playLineSequence(scene.contextLines, () => {
        showJudgeDilemmaOverlay(scene);
      });
    } else if (scene.type === 'judge_verdict') {
      playLineSequence(scene.introLines, () => {
        showJudgeVerdictComposer(scene);
      });
    }
  }

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === ' ' || ev.key === 'Enter') {
      if (showingOverlay === 'none' && !closeDrawerFn && !ledgerModalEl) {
        ev.preventDefault();
        handleAdvanceDialogue();
      }
    } else if (ev.key === 'e' || ev.key === 'E') {
      if (closeDrawerFn) {
        closeDrawerFn();
        closeDrawerFn = null;
      } else if (showingOverlay === 'none') {
        evidenceBtn.click();
      }
    } else if (ev.key === 'ArrowRight') {
      const scene = script.scenes[currentSceneId];
      if (scene?.type === 'cross_exam' && crossExamPhase === 'statements' && !closeDrawerFn) {
        stmtIndex = (stmtIndex + 1) % scene.statements.length;
        renderCrossExamStatement(scene);
      }
    } else if (ev.key === 'ArrowLeft') {
      const scene = script.scenes[currentSceneId];
      if (scene?.type === 'cross_exam' && crossExamPhase === 'statements' && !closeDrawerFn) {
        stmtIndex = (stmtIndex - 1 + scene.statements.length) % scene.statements.length;
        renderCrossExamStatement(scene);
      }
    }
  };

  window.addEventListener('keydown', onKeyDown);

  function cleanup(): void {
    stopTyping();
    if (shoutTimer) window.clearTimeout(shoutTimer);
    if (shakeTimer) window.clearTimeout(shakeTimer);
    if (flashTimer) window.clearTimeout(flashTimer);
    window.removeEventListener('keydown', onKeyDown);
    closeDrawerFn?.();
    ledgerModalEl?.remove();
    soundEngine.stopBgm();
  }

  enterCurrentScene();
  return cleanup;
}
