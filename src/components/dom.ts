export type ChildNode = HTMLElement | Text | string | number | false | null | undefined;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | boolean | ((ev: Event) => void) | undefined>,
  children?: ChildNode | ChildNode[],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val === undefined || val === false) continue;
      if (key.startsWith('on') && typeof val === 'function') {
        const eventName = key.slice(2).toLowerCase();
        node.addEventListener(eventName, val as EventListener);
      } else if (key === 'className' && typeof val === 'string') {
        node.className = val;
      } else if (val === true) {
        node.setAttribute(key, '');
      } else if (typeof val === 'string') {
        node.setAttribute(key, val);
      }
    }
  }
  appendChildren(node, children);
  return node;
}

export function appendChildren(parent: HTMLElement, children?: ChildNode | ChildNode[]): void {
  if (children === undefined || children === null || children === false) return;
  const arr = Array.isArray(children) ? children : [children];
  for (const child of arr) {
    if (child === undefined || child === null || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      parent.appendChild(document.createTextNode(String(child)));
    } else {
      parent.appendChild(child);
    }
  }
}

export function createAudioControls(
  sound: {
    isMuted(): boolean;
    setMuted(m: boolean): void;
    isBgmEnabled(): boolean;
    setBgmEnabled(e: boolean): void;
    playUiClick(): void;
  },
  onToggle?: () => void,
): HTMLElement {
  const bgmBtn = el(
    'button',
    {
      id: 'btn-toggle-bgm',
      type: 'button',
      className: 'btn btn-secondary btn-sm',
      onClick: () => {
        sound.setBgmEnabled(!sound.isBgmEnabled());
        sound.playUiClick();
        bgmBtn.textContent = sound.isBgmEnabled() ? '配樂：開' : '配樂：關';
        onToggle?.();
      },
    },
    sound.isBgmEnabled() ? '配樂：開' : '配樂：關',
  );

  const muteBtn = el(
    'button',
    {
      id: 'btn-toggle-mute',
      type: 'button',
      className: 'btn btn-secondary btn-sm',
      onClick: () => {
        sound.setMuted(!sound.isMuted());
        if (!sound.isMuted()) sound.playUiClick();
        muteBtn.textContent = sound.isMuted() ? '靜音中' : '音效：開';
        onToggle?.();
      },
    },
    sound.isMuted() ? '靜音中' : '音效：開',
  );

  return el('div', { className: 'top-nav-right' }, [bgmBtn, muteBtn]);
}
