import type { ReactNode } from 'react';
export interface SiteEntryProps {
  children: ReactNode;
}
export interface EntryContentProps extends SiteEntryProps {
  onReady: () => void;
}
export interface PagePreloaderProps {
  reduced: boolean;
  onComplete?: () => void;
}
export interface FlaskMixerProps {
  reduced: boolean;
}
export type FlaskPourProps = FlaskMixerProps;

export interface FlaskSceneHandle {
  dispose: () => void;
}
export type RealisticFlaskProps = PagePreloaderProps;
