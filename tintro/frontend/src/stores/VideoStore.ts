import { makeAutoObservable } from 'mobx';
import creativePortfolioImg from '../assets/images/creative-portfolio.jpg';
import minimalDesignerImg from '../assets/images/minimal-designer.jpg';
import modernAgencyImg from '../assets/images/modern-agency.jpg';
import templateFoodImg from '../assets/images/template-food.png';
import type {
  VideoAspectRatio,
  VideoAudioTrackId,
  VideoClip,
  VideoPanelTab,
} from '../types/video';

export class VideoStore {
  projectName = 'Tintro Reel 2026';
  aspectRatio: VideoAspectRatio = '16:9';
  audioTrack: VideoAudioTrackId = 'lofi';
  audioVolume = 0.25;
  activeTab: VideoPanelTab = 'clips';
  currentTime = 0;
  isPlaying = false;
  clips: VideoClip[] = [];
  selectedClipId: string | null = null;
  private idCounter = 0;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
    this.loadSampleProject();
  }

  private nextId(): string {
    this.idCounter += 1;
    return `clip-${Date.now()}-${this.idCounter}`;
  }

  loadSampleProject(): void {
    this.clips = [
      {
        id: 'clip-intro',
        title: 'Create Without Limits',
        subtitle: 'Tintro Creative Suite · 2026',
        mediaType: 'image',
        src: creativePortfolioImg,
        color: '#20243a',
        durationSec: 3.5,
        transition: 'fade',
        filter: 'vivid',
        kenBurns: true,
        textPosition: 'center',
        textColor: '#ffffff',
        fontSize: 54,
      },
      {
        id: 'clip-agency',
        title: 'Build Bold Brands',
        subtitle: 'Photoshop filters · Blend modes · Layers',
        mediaType: 'image',
        src: modernAgencyImg,
        color: '#1e1b4b',
        durationSec: 3.5,
        transition: 'zoom',
        filter: 'cinema',
        kenBurns: true,
        textPosition: 'bottom',
        textColor: '#ffffff',
        fontSize: 46,
      },
      {
        id: 'clip-food',
        title: 'Fresh Promo Reels',
        subtitle: 'Export HD WebM right from your browser',
        mediaType: 'image',
        src: templateFoodImg,
        color: '#7c2d12',
        durationSec: 3.5,
        transition: 'slide-left',
        filter: 'warm',
        kenBurns: true,
        textPosition: 'bottom',
        textColor: '#ffffff',
        fontSize: 46,
      },
      {
        id: 'clip-outro',
        title: 'Design. Edit. Share.',
        subtitle: 'Made in India with Tintro Studio',
        mediaType: 'image',
        src: minimalDesignerImg,
        color: '#111827',
        durationSec: 3.5,
        transition: 'fade',
        filter: 'bw',
        kenBurns: true,
        textPosition: 'center',
        textColor: '#ffffff',
        fontSize: 52,
      },
    ];
    this.selectedClipId = this.clips[0]?.id ?? null;
    this.currentTime = 0;
  }

  get totalDuration(): number {
    return this.clips.reduce((sum, clip) => sum + clip.durationSec, 0);
  }

  get selectedClip(): VideoClip | null {
    return this.clips.find((c) => c.id === this.selectedClipId) ?? null;
  }

  getActiveClipAt(timeSec: number): {
    clip: VideoClip | null;
    index: number;
    localTime: number;
    progress: number;
  } {
    let cursor = 0;
    for (let i = 0; i < this.clips.length; i += 1) {
      const clip = this.clips[i];
      if (timeSec < cursor + clip.durationSec || i === this.clips.length - 1) {
        const localTime = Math.max(0, Math.min(clip.durationSec, timeSec - cursor));
        return {
          clip,
          index: i,
          localTime,
          progress: clip.durationSec > 0 ? localTime / clip.durationSec : 0,
        };
      }
      cursor += clip.durationSec;
    }
    return { clip: null, index: -1, localTime: 0, progress: 0 };
  }

  getClipStartTime(id: string): number {
    let cursor = 0;
    for (const clip of this.clips) {
      if (clip.id === id) return cursor;
      cursor += clip.durationSec;
    }
    return 0;
  }

  setProjectName(name: string): void {
    this.projectName = name;
  }

  setAspectRatio(ratio: VideoAspectRatio): void {
    this.aspectRatio = ratio;
  }

  setAudioTrack(track: VideoAudioTrackId): void {
    this.audioTrack = track;
  }

  setAudioVolume(volume: number): void {
    this.audioVolume = Math.max(0, Math.min(1, volume));
  }

  setActiveTab(tab: VideoPanelTab): void {
    this.activeTab = tab;
  }

  setCurrentTime(timeSec: number): void {
    this.currentTime = Math.max(0, Math.min(this.totalDuration, timeSec));
  }

  setIsPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  selectClip(id: string): void {
    this.selectedClipId = id;
    this.currentTime = this.getClipStartTime(id) + 0.01;
  }

  updateSelectedClip(patch: Partial<VideoClip>): void {
    const clip = this.selectedClip;
    if (!clip) return;
    Object.assign(clip, patch);
  }

  addSolidClip(): void {
    const colors = ['#312e81', '#831843', '#134e4a', '#1e293b', '#581c87'];
    const clip: VideoClip = {
      id: this.nextId(),
      title: 'New Scene',
      subtitle: 'Edit title in Text tab',
      mediaType: 'solid',
      src: '',
      color: colors[this.clips.length % colors.length],
      durationSec: 3,
      transition: 'fade',
      filter: 'original',
      kenBurns: false,
      textPosition: 'center',
      textColor: '#ffffff',
      fontSize: 48,
    };
    this.clips.push(clip);
    this.selectClip(clip.id);
  }

  addMediaClip(mediaType: 'image' | 'video', title: string, src: string, durationSec = 4): void {
    const clip: VideoClip = {
      id: this.nextId(),
      title,
      subtitle: '',
      mediaType,
      src,
      color: '#111827',
      durationSec: Math.max(1, Math.min(15, Math.round(durationSec * 10) / 10)),
      transition: 'fade',
      filter: 'original',
      kenBurns: mediaType === 'image',
      textPosition: 'bottom',
      textColor: '#ffffff',
      fontSize: 44,
    };
    this.clips.push(clip);
    this.selectClip(clip.id);
  }

  duplicateSelectedClip(): void {
    const idx = this.clips.findIndex((c) => c.id === this.selectedClipId);
    if (idx < 0) return;
    const copy: VideoClip = {
      ...this.clips[idx],
      id: this.nextId(),
      title: `${this.clips[idx].title} (Copy)`,
    };
    this.clips.splice(idx + 1, 0, copy);
    this.selectClip(copy.id);
  }

  deleteSelectedClip(): void {
    if (this.clips.length <= 1 || !this.selectedClipId) return;
    const idx = this.clips.findIndex((c) => c.id === this.selectedClipId);
    if (idx < 0) return;
    this.clips.splice(idx, 1);
    const next = this.clips[Math.min(idx, this.clips.length - 1)];
    this.selectedClipId = next?.id ?? null;
    this.currentTime = Math.min(this.currentTime, this.totalDuration);
  }

  moveSelectedClip(direction: -1 | 1): void {
    const idx = this.clips.findIndex((c) => c.id === this.selectedClipId);
    if (idx < 0) return;
    const target = idx + direction;
    if (target < 0 || target >= this.clips.length) return;
    const [item] = this.clips.splice(idx, 1);
    this.clips.splice(target, 0, item);
    this.currentTime = this.getClipStartTime(item.id) + 0.01;
  }
}
