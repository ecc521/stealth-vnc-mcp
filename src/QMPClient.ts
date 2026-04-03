import * as net from 'net';

export class QMPClient {
  private host: string;
  private port: number;
  private client: net.Socket | null = null;
  private buffer: string = '';

  constructor(host = '127.0.0.1', port = 4444) {
    this.host = host;
    this.port = port;
  }

  public async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client = new net.Socket();
      
      this.client.connect(this.port, this.host, () => {
        // Connected! Wait for QEMU greeting
      });

      this.client.on('error', (err) => {
        reject(new Error(`Failed to connect to QMP at ${this.host}:${this.port}. Is UTM running with -qmp? Error: ${err.message}`));
      });
      
      let handshakeSent = false;

      this.client.on('data', (data) => {
        this.buffer += data.toString();
        const messages = this.buffer.split('\n');
        this.buffer = messages.pop() || '';

        for (const message of messages) {
          if (!message.trim()) continue;
          const parsed = JSON.parse(message);
          
          if (!handshakeSent && parsed.QMP) {
            this.rawSend({ execute: 'qmp_capabilities' });
            handshakeSent = true;
          } else if (handshakeSent && Object.keys(parsed).includes('return')) {
            resolve();
          }
        }
      });
    });
  }

  public rawSend(payload: Record<string, any>): void {
    if (!this.client) throw new Error('Socket not connected.');
    this.client.write(JSON.stringify(payload) + '\n');
  }

  public async execute(cmd: string, args?: Record<string, any>): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.client) return reject(new Error('Socket not connected.'));
      
      const payload: Record<string, any> = { execute: cmd };
      if (args) payload.arguments = args;

      const responseHandler = (data: Buffer) => {
        const raw = data.toString().split('\n')[0];
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (Object.keys(parsed).includes('return')) {
              this.client?.removeListener('data', responseHandler);
              resolve(parsed.return);
            }
          } catch (e) {
            // Ignore incomplete buffers
          }
        }
      };

      this.client.on('data', responseHandler);
      this.rawSend(payload);
    });
  }

  public disconnect(): void {
    this.client?.destroy();
    this.client = null;
  }
}
