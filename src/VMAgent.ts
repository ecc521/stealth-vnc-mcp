import { VNCClient } from './VNCClient';
import sharp from 'sharp';

export class VMAgent {
  private vnc: VNCClient;
  
  // VNC tracks pointer mathematically exactly via Absolute Space mappings. We natively track local cursor boundaries!
  public cursorX = 512; 
  public cursorY = 384;
  
  // RFB payload structurally maps to exactly 8 boolean registers internally natively representing the hardware switches.
  private btnState: boolean[] = [false, false, false, false, false, false, false, false];

  constructor(client: VNCClient) {
    this.vnc = client;
  }

  // Parses mathematical inputs functionally matching standard X11 Keysym physical registries
  private getKeysym(char: string): number | null {
    if (char.length === 1) {
      return char.charCodeAt(0);
    }
    const special: Record<string, number> = {
      'meta': 0xFFEB, // Super L (Windows Key)
      'enter': 0xFF0D,
      'space': 0x0020,
      'backspace': 0xFF08,
      'tab': 0xFF09,
      'esc': 0xFF1B,
      'shift': 0xFFE1
    };
    return special[char.toLowerCase()] || null;
  }

  public async mouseMove(dx: number, dy: number): Promise<void> {
    const dims = this.vnc.getScreenDimensions();
    this.cursorX = Math.max(0, Math.min(dims.width - 1, this.cursorX + dx));
    this.cursorY = Math.max(0, Math.min(dims.height - 1, this.cursorY + dy));

    // The nodejs-rfb wrapper natively accepts variable argument destruction: (x, y, btn1, btn2, ..., btn8)
    const args: any[] = [this.cursorX, this.cursorY, ...this.btnState];
    // @ts-ignore
    this.vnc.native.sendPointerEvent(...args);
  }

  public async mouseMoveAbsolute(targetX: number, targetY: number): Promise<void> {
    const dx = Math.round(targetX - this.cursorX);
    const dy = Math.round(targetY - this.cursorY);
    await this.mouseMove(dx, dy);
  }

  public async mouseToggle(button = 'Left', down = true): Promise<void> {
    const mappings: Record<string, number> = {
      'Left': 0, 'Middle': 1, 'Right': 2,
      'WheelUp': 3, 'WheelDown': 4
    };
    
    const idx = mappings[button];
    if (idx !== undefined) {
      this.btnState[idx] = down;
    }

    const args: any[] = [this.cursorX, this.cursorY, ...this.btnState];
    // @ts-ignore
    this.vnc.native.sendPointerEvent(...args);
  }

  public async mouseClick(button = 'Left'): Promise<void> {
    await this.mouseToggle(button, true);
    await new Promise(r => setTimeout(r, 10)); // tiny VNC physical debounce delay
    await this.mouseToggle(button, false);
  }

  public async keyboardTypeChar(char: string): Promise<void> {
    const keysym = this.getKeysym(char);
    if (!keysym) return;

    this.vnc.native.sendKeyEvent(keysym, true);
    await new Promise(r => setTimeout(r, 10));
    this.vnc.native.sendKeyEvent(keysym, false);
  }

  public async typeText(text: string, delayMs: number = 80): Promise<void> {
    for (const char of text) {
      await this.keyboardTypeChar(char);
      const delta = delayMs + (Math.random() * 40 - 20); // +/- 20ms biological deviance
      await new Promise(r => setTimeout(r, Math.max(10, delta)));
    }
  }

  /**
   * Drops the absolute framebuffer frame directly via pure TCP queue buffer memory!
   * Compresses via Native Sharp to Lossless PNG organically.
   */
  public async takeScreenshot(): Promise<Buffer> {
    const rawPixels = await this.vnc.getRawFramebuffer();
    const dims = this.vnc.getScreenDimensions();

    const pngBuffer = await sharp(rawPixels, {
      raw: { width: dims.width, height: dims.height, channels: 4 } // VNC outputs raw RGBA mathematically
    }).png().toBuffer();

    return pngBuffer;
  }
}
