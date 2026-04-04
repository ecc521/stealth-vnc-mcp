import * as net from 'net';
import { EventEmitter } from 'events';

export class QMPClient extends EventEmitter {
  private host: string;
  private port: number;
  private client: net.Socket | null = null;
  private buffer: string = '';
  private messageIdCounter: number = 0;
  private pendingRequests: Map<string | number, { resolve: (data: any) => void; reject: (err: Error) => void }> = new Map();

  constructor(host = '127.0.0.1', port = 4444) {
    super();
    this.host = host;
    this.port = port;
  }

  public async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client = new net.Socket();
      
      this.client.connect(this.port, this.host, () => {
        // Connected! Wait for QEMU greeting
      });

      this.client.on('error', (err: Error) => {
        reject(new Error(`Failed to connect to QMP at ${this.host}:${this.port}. Is UTM running with -qmp? Error: ${err.message}`));
      });
      
      let handshakeSent = false;

      this.client.on('data', (data: Buffer) => {
        this.buffer += data.toString();
        
        let newlineIdx;
        while ((newlineIdx = this.buffer.indexOf('\n')) !== -1) {
          const messageStr = this.buffer.slice(0, newlineIdx);
          this.buffer = this.buffer.slice(newlineIdx + 1);
          
          if (!messageStr.trim()) continue;
          
          try {
            const parsed = JSON.parse(messageStr);
            this.handleMessage(parsed, () => {
              if (!handshakeSent && parsed.QMP) {
                // Send qmp_capabilities handshake
                this.rawSend({ execute: 'qmp_capabilities' });
                handshakeSent = true;
              } else if (handshakeSent && Object.keys(parsed).includes('return')) {
                // Handshake complete
                resolve();
              }
            });
          } catch (e) {
            // Log or ignore JSON parse errors
          }
        }
      });
      
      this.client.on('close', () => {
        this.emit('close');
        // reject pending requests
        for (const [id, promise] of this.pendingRequests) {
          promise.reject(new Error('QMP Socket closed'));
        }
        this.pendingRequests.clear();
      });
    });
  }

  private handleMessage(parsed: any, internalHandshakeHandler?: () => void): void {
    if (parsed.event) {
      // QEMU Asynchronous Event
      this.emit('event', parsed);
      this.emit(parsed.event, parsed.data); // e.g. emit('SHUTDOWN')
    } else if (parsed.id !== undefined && this.pendingRequests.has(parsed.id)) {
      // Correlated Response
      const request = this.pendingRequests.get(parsed.id)!;
      this.pendingRequests.delete(parsed.id);
      
      if (parsed.error) {
        request.reject(new Error(parsed.error.desc || JSON.stringify(parsed.error)));
      } else {
        request.resolve(parsed.return);
      }
    } else if (internalHandshakeHandler) {
      // If we got an uncorrelated response during startup (like the handshake return)
      internalHandshakeHandler();
    }
  }

  public rawSend(payload: Record<string, any>): void {
    if (!this.client) throw new Error('Socket not connected.');
    this.client.write(JSON.stringify(payload) + '\n');
  }

  public async execute(cmd: string, args?: Record<string, any>): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.client) return reject(new Error('Socket not connected.'));
      
      const id = ++this.messageIdCounter;
      const payload: Record<string, any> = { execute: cmd, id: id };
      if (args) payload.arguments = args;

      this.pendingRequests.set(id, { resolve, reject });
      this.rawSend(payload);
    });
  }

  public disconnect(): void {
    this.client?.destroy();
    this.client = null;
    this.pendingRequests.clear();
  }
}
