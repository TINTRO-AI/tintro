export type VideoAspectRatio = '16:9' | '9:16' | '1:1' | '4:5';

export type VideoTransition = 'none' | 'fade' | 'zoom' | 'slide-left';

export type VideoFilterId =
  | 'original'
  | 'vivid'
  | 'cinema'
  | 'bw'
  | 'warm'
  | 'retro';

export type VideoAudioTrackId = 'none' | 'lofi' | 'upbeat' | 'cinematic';

export type VideoTextPosition = 'top' | 'center' | 'bottom';

export type VideoPanelTab = 'clips' | 'text' | 'filters' | 'motion' | 'audio';

export interface VideoClip {
  id: string;
  title: string;
  subtitle: string;
  mediaType: 'image' | 'video' | 'solid';
  src: string;
  color: string;
  durationSec: number;
  transition: VideoTransition;
  filter: VideoFilterId;
  kenBurns: boolean;
  textPosition: VideoTextPosition;
  textColor: string;
  fontSize: number;
  fontFamily?: string;
  fontWeight?: '400' | '600' | '700' | '800';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  textUppercase?: boolean;
  textBgEnabled?: boolean;
  textBgColor?: string;
  textStrokeWidth?: number;
  textStrokeColor?: string;
  textShadow?: boolean;
}

export const ASPECT_RATIO_DIMENSIONS: Record<
  VideoAspectRatio,
  { width: number; height: number; label: string; tag: string }
> = {
  '16:9': { width: 1280, height: 720, label: '16:9', tag: 'YouTube' },
  '9:16': { width: 720, height: 1280, label: '9:16', tag: 'Reels / Shorts' },
  '1:1': { width: 900, height: 900, label: '1:1', tag: 'Square Post' },
  '4:5': { width: 864, height: 1080, label: '4:5', tag: 'Portrait' },
};
