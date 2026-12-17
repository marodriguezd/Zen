export interface SubAppSyncDetail {
  language?: string;
  theme?: string;
  type?: string;
  app?: string;
}

export interface ZenSessionStateDetail {
  active: boolean;
  isPaused?: boolean;
  app: 'bubble' | 'hydro' | 'challenge';
}

export interface ZenPauseSessionDetail {
  pause: boolean;
  exit?: boolean;
}

export interface ZenSessionActiveDetail {
  active: boolean;
}

export interface ZenTabChangeDetail {
  tab: string;
}

declare global {
  interface WindowEventMap {
    'zen-sync': CustomEvent<void>;
    'subapp-sync': CustomEvent<SubAppSyncDetail>;
    'zen-session-state': CustomEvent<ZenSessionStateDetail>;
    'zen-session-active': CustomEvent<ZenSessionActiveDetail>;
    'zen-pause-session': CustomEvent<ZenPauseSessionDetail>;
    'zen-store-update': CustomEvent<void>;
    'zen-tab-change': CustomEvent<ZenTabChangeDetail>;
  }
}
