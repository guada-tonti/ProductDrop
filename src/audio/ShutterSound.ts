type AudioFactory = (url: string) => HTMLAudioElement;

/** Short shutter effects only. No audio context, continuous playback or render loop. */
export class ShutterSound {
  enabled = true;
  private clips = new Map<string, HTMLAudioElement>();
  private playbackId = 0;
  constructor(private baseUrl: string, private createAudio: AudioFactory = url => new Audio(url), private onBlocked: (blocked: boolean) => void = () => {}) {}
  private getClip(name: string) {
    let clip = this.clips.get(name);
    if (!clip) {
      const file = name === 'open' ? 'shutter-open-cinematic.mp3' : 'shutter-close-cinematic.wav';
      clip = this.createAudio(`${this.baseUrl}audio/${file}`);
      clip.preload = 'auto'; clip.volume = 0.38;
      this.clips.set(name, clip);
    }
    return clip;
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) { this.getClip('open').load(); this.getClip('close').load(); }
    else this.stop();
    return this.enabled;
  }
  play(state: 'CLOSED' | 'OPEN') {
    if (!this.enabled) return;
    this.stop();
    const clip = this.getClip(state === 'OPEN' ? 'open' : 'close');
    clip.currentTime = 0;
    const playbackId = this.playbackId;
    void clip.play().then(() => {
      if (playbackId === this.playbackId) this.onBlocked(false);
    }).catch((error: unknown) => {
      if (playbackId === this.playbackId && (error as {name?: string})?.name === 'NotAllowedError') this.onBlocked(true);
    });
  }
  stop() { this.playbackId++; this.clips.forEach(clip => { clip.pause(); clip.currentTime = 0; }); }
  dispose() {
    this.stop();
    this.clips.forEach(clip => { clip.removeAttribute('src'); clip.load(); });
    this.clips.clear();
  }
}
