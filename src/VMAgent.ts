import * as fs from 'fs';
import { QMPClient } from './QMPClient';

export class VMAgent {
  private qmp: QMPClient;
  private qkeyMap: Record<string, string> = {
    ' ': 'spc', '\n': 'ret', '\r': 'ret', '\t': 'tab',
    '-': 'minus', '=': 'equal', '[': 'bracket_left', ']': 'bracket_right',
    ';': 'semicolon', "'": 'apostrophe', '`': 'grave_accent',
    '\\': 'backslash', ',': 'comma', '.': 'dot', '/': 'slash'
  };

  constructor(client: QMPClient) {
    this.qmp = client;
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

  public async takeScreenshot(filepath = '/tmp/screendump.ppm'): Promise<string> {
    await this.qmp.execute('screendump', { filename: filepath });
    return filepath;
  }
}
