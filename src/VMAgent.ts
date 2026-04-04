import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { QMPClient } from './QMPClient';

export interface ScreenshotOptions {
  filepath?: string;
  format?: 'png' | 'ppm';
  returnBuffer?: boolean;
}

export class VMAgent {
  private qmp: QMPClient;
  private qkeyMap: Record<string, string> = {
    ' ': 'spc', '\n': 'ret', '\r': 'ret', '\t': 'tab',
    '-': 'minus', '=': 'equal', '[': 'bracket_left', ']': 'bracket_right',
    ';': 'semicolon', "'": 'apostrophe', '`': 'grave_accent',
    '\\': 'backslash', ',': 'comma', '.': 'dot', '/': 'slash',
    'meta': 'meta_l', 'enter': 'ret'
  };

  private vmName: string;

  constructor(client: QMPClient, vmName: string = 'Windows OpenClaw') {
    this.qmp = client;
    this.vmName = vmName;
  }

  private charToQKeycode(char: string): string | null {
    if (/^[a-z0-9]$/i.test(char)) return char.toLowerCase();
    return this.qkeyMap[char] || null;
  }

  public async mouseMove(dx: number, dy: number): Promise<void> {
    await this.qmp.execute('input-send-event', { events: [
      { type: 'rel', data: { axis: 'x', value: dx } },
      { type: 'rel', data: { axis: 'y', value: dy } }
    ]});
  }

  public async mouseToggle(button = 'Left', down = true): Promise<void> {
    await this.qmp.execute('input-send-event', { events: [
      { type: 'btn', data: { button, down } }
    ]});
  }

  public async mouseClick(button = 'Left'): Promise<void> {
    await this.mouseToggle(button, true);
    await this.mouseToggle(button, false);
  }

  public async keyboardTypeChar(char: string): Promise<void> {
    const qkey = this.charToQKeycode(char);
    if (!qkey) return;

    const needsShift = /[A-Z!@#$%^&*()_+{}|:"<>?~]/.test(char);

    if (needsShift) {
      await this.qmp.execute('input-send-event', { events: [{ type: 'key', data: { key: { type: 'qcode', data: 'shift' }, down: true } }] });
    }

    await this.qmp.execute('input-send-event', { events: [{ type: 'key', data: { key: { type: 'qcode', data: qkey }, down: true } }] });
    await this.qmp.execute('input-send-event', { events: [{ type: 'key', data: { key: { type: 'qcode', data: qkey }, down: false } }] });

    if (needsShift) {
      await this.qmp.execute('input-send-event', { events: [{ type: 'key', data: { key: { type: 'qcode', data: 'shift' }, down: false } }] });
    }
  }

  public async typeText(text: string, delayMs: number = 80): Promise<void> {
    for (const char of text) {
      await this.keyboardTypeChar(char);
      const delta = delayMs + (Math.random() * 40 - 20); // +/- 20ms jitter
      await new Promise(r => setTimeout(r, Math.max(10, delta)));
    }
  }

  /**
   * Captures the screen of the VM using QMP `screendump`.
   * 
   * @note App Sandbox unconditionally blocks mounting true abstract RAMDisks natively.
   * If `returnBuffer` is enabled, this natively drops a Unix Named Pipe (FIFO) inside the permitted XPC Sandbox,
   * fundamentally achieving true zero-disk in-memory transmission.
   */
  public async takeScreenshot(options: ScreenshotOptions | string = {}): Promise<string | Buffer> {
    const opts = typeof options === 'string' ? { filepath: options } : options;
    const format = opts.format || (opts.filepath && opts.filepath.endsWith('.png') ? 'png' : 'ppm');
    
    // Sandbox Constraints: UTM delegates execution strictly to its QEMUHelper XPC Service! 
    const sandboxTmp = path.join(os.homedir(), 'Library', 'Containers', 'com.utmapp.QEMUHelper', 'Data', 'tmp');
    const baseDir = fs.existsSync(sandboxTmp) ? sandboxTmp : os.tmpdir();

    // FIFO Native Memory Buffer Routine
    if (opts.returnBuffer) {
      if (format !== 'ppm') throw new Error(`Named Pipes only natively support sequential uncompressed PPM streams. PNG compression will intentionally crash QEMU via ESPIPE.`);
      const { execFileSync } = require('child_process');
      const pipePath = path.join(baseDir, `screendump_${Date.now()}_${Math.random().toString(36).substring(7)}.pipe`);
      
      execFileSync('mkfifo', [pipePath]);
      
      const bufferPromise = new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        const stream = fs.createReadStream(pipePath);
        stream.on('data', c => chunks.push(c as Buffer));
        stream.on('end', () => {
          try { fs.unlinkSync(pipePath); } catch (e) {}
          resolve(Buffer.concat(chunks));
        });
        stream.on('error', e => {
          try { fs.unlinkSync(pipePath); } catch (err) {}
          reject(e);
        });
      });

      // Synchronize QEMU dump structurally after pipe read begins inherently handling blocks natively
      await this.qmp.execute('screendump', { filename: pipePath });
      return bufferPromise;
    }

    // Standard Physical File Backup Routing
    const filepath = opts.filepath || path.join(baseDir, `screendump_${Date.now()}_${Math.random().toString(36).substring(7)}.${format}`);
    const args: any = { filename: filepath };
    if (format === 'png') args.format = 'png';

    await this.qmp.execute('screendump', args);
    return filepath;
  }
}
