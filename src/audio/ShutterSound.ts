type AudioFactory = (url: string) => HTMLAudioElement;

/** Short user-enabled effects only. No audio context, continuous playback or render loop. */
export class ShutterSound {
  enabled = false;
  private clips = new Map<string, HTMLAudioElement>();
  constructor(private baseUrl: string, private createAudio: AudioFactory = url => new Audio(url)) {}
  private getClip(name: string) {
    let clip = this.clips.get(name);
    if (!clip) {
      clip = this.createAudio(`${this.baseUrl}audio/shutter-${name}.wav`);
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
    void clip.play().catch(() => { /* A blocked media request must not block navigation. */ });
  }
  stop() { this.clips.forEach(clip => { clip.pause(); clip.currentTime = 0; }); }
  dispose() {
    this.stop();
    this.clips.forEach(clip => { clip.removeAttribute('src'); clip.load(); });
    this.clips.clear();
  }
}
