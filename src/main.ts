import { openDebriefCodexModal } from './components/DebriefCodexModal';
import { renderCaseSelectScreen } from './components/CaseSelectScreen';
import { renderCourtroomStage } from './components/CourtroomStage';
import { renderPrepLoadoutScreen } from './components/PrepLoadoutScreen';
import { renderRoleSelectScreen } from './components/RoleSelectScreen';
import { renderTitleScreen } from './components/TitleScreen';
import { renderVerdictScreen } from './components/VerdictScreen';
import { PLAYABLE_CASES } from './data/casesCatalog';
import { recordMatchResult } from './engine/saveStore';
import type { MatchResult, PlayableRole } from './engine/types';

type RouteState =
  | { view: 'title' }
  | { view: 'cases' }
  | { view: 'roles'; caseId: string }
  | { view: 'loadout'; caseId: string; role: PlayableRole }
  | { view: 'courtroom'; caseId: string; role: PlayableRole; selectedAceIds: string[] }
  | { view: 'verdict'; caseId: string; result: MatchResult };

const appEl = document.getElementById('app');
if (!appEl) {
  throw new Error('Missing #app root container');
}

let activeCleanup: (() => void) | null = null;
let route: RouteState = { view: 'title' };

function navigate(nextRoute: RouteState): void {
  activeCleanup?.();
  activeCleanup = null;
  route = nextRoute;
  render();
  window.scrollTo(0, 0);
}

function render(): void {
  if (!appEl) return;

  if (route.view === 'title') {
    renderTitleScreen(appEl, {
      onStart: () => navigate({ view: 'cases' }),
    });
    return;
  }

  if (route.view === 'cases') {
    renderCaseSelectScreen(appEl, {
      onBackTitle: () => navigate({ view: 'title' }),
      onSelectCase: (caseId) => navigate({ view: 'roles', caseId }),
      onOpenCodex: (caseId) => {
        const def = PLAYABLE_CASES[caseId];
        if (def) openDebriefCodexModal(def);
      },
    });
    return;
  }

  const caseDef = PLAYABLE_CASES[route.caseId];
  if (!caseDef) {
    navigate({ view: 'cases' });
    return;
  }

  if (route.view === 'roles') {
    renderRoleSelectScreen(appEl, {
      caseDef,
      onBackCases: () => navigate({ view: 'cases' }),
      onSelectRole: (role) => navigate({ view: 'loadout', caseId: caseDef.id, role }),
    });
    return;
  }

  if (route.view === 'loadout') {
    renderPrepLoadoutScreen(appEl, {
      caseDef,
      role: route.role,
      onBackRoles: () => navigate({ view: 'roles', caseId: caseDef.id }),
      onBeginTrial: (selectedAceIds) =>
        navigate({
          view: 'courtroom',
          caseId: caseDef.id,
          role: route.role,
          selectedAceIds,
        }),
    });
    return;
  }

  if (route.view === 'courtroom') {
    activeCleanup = renderCourtroomStage(appEl, {
      caseDef,
      role: route.role,
      selectedAceIds: route.selectedAceIds,
      onExitToRoles: () => navigate({ view: 'roles', caseId: caseDef.id }),
      onFinish: (result) => {
        recordMatchResult(result);
        navigate({ view: 'verdict', caseId: caseDef.id, result });
      },
    });
    return;
  }

  if (route.view === 'verdict') {
    renderVerdictScreen(appEl, {
      caseDef,
      result: route.result,
      onReplayRole: (role) => navigate({ view: 'loadout', caseId: caseDef.id, role }),
      onSwitchRoleSelect: () => navigate({ view: 'roles', caseId: caseDef.id }),
      onBackCases: () => navigate({ view: 'cases' }),
      onOpenCodex: () => openDebriefCodexModal(caseDef),
    });
  }
}

render();
