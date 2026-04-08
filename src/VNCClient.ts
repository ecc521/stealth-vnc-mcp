import { VncClient as NativeVncClient } from '@computernewb/nodejs-rfb';

export class VNCClient {
  public native: NativeVncClient;

  constructor() {
    this.native = new NativeVncClient({ debug: false });
  }

  public connect(host: string, port: number, password?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.native.once('authenticated', () => resolve());
      // A fallback if security type is None and it doesn't emit authenticated, though VncClient source shows it does.
      
      this.native.once('error', (err: any) => reject(err));
      this.native.once('connectError', (err: any) => reject(err));

      const auth = password ? { password } : undefined;

      // `path: null` is explicitly required due to a strict `=== null` evaluation inside nodejs-rfb connection syntax
      this.native.connect({ host, port, path: null, auth });
    });
  }

  public disconnect(): void {
    if (this.native.connected) {
      this.native.disconnect();
    }
  }

  public getScreenDimensions(): { width: number, height: number } {
    return {
      width: this.native.clientWidth || 1024,
      height: this.native.clientHeight || 768
    };
  }

  /**
   * Natively requests an explicit snapshot of the current TCP graphical matrix out of the RFB stream payload.
   */
  public async getRawFramebuffer(): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      if (!this.native.connected) {
         return reject(new Error('VNC Client physically disconnected. Cannot capture frame.'));
      }

      this.native.once('frameUpdated', (fb: any) => {
        // Return a structural snapshot clone to prevent the RFB loop from overwriting pixel arrays natively in memory
        resolve(Buffer.from(fb || this.native.fb));
      });

      // Force a full uncompressed frame-buffer request dynamically (true = fully redraw matrix)
      this.native.requestFrameUpdate(true);
    });
  }
}
