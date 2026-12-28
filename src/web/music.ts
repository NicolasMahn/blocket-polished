import song from './assets/music.mp3';

const VOLUME = 0.125;

/** The song that plays during a round. It always starts from the beginning. */
export class Music {
  muted = false;
  private playing = false;
  private readonly audio = new Audio();
  private context: AudioContext | undefined;

  constructor() {
    this.audio.preload = 'none';
    this.audio.src = song;
    this.audio.loop = true;
    // A page in the background stands still, so its music does too.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.audio.pause();
      else if (this.playing && !this.muted) this.play();
    });
  }

  start() {
    this.stop();
    this.playing = true;
    if (!this.muted) this.play();
  }

  stop() {
    this.playing = false;
    this.audio.pause();
    this.audio.currentTime = 0;
  }

  toggleMuted() {
    this.muted = !this.muted;
    if (this.playing) this.start();
  }

  private play() {
    this.context ??= this.connect();
    // A browser may refuse sound. The game goes on without it.
    this.context.resume().catch(() => undefined);
    this.audio.play().catch(() => undefined);
  }

  /** iPhones ignore `audio.volume`, so the volume needs a node of its own. */
  private connect(): AudioContext {
    const context = new AudioContext();
    const gain = new GainNode(context, { gain: VOLUME });
    context.createMediaElementSource(this.audio).connect(gain).connect(context.destination);
    return context;
  }
}
