import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { execFile } from 'child_process';
import { execFileSync } from 'child_process';
import { promisify } from 'util';
import * as plist from 'plist';

const execFileAsync = promisify(execFile);

export class UTMManager {
  private utmAppPath: string;

  constructor(utmAppPath: string = '/Applications/UTM.app') {
    this.utmAppPath = utmAppPath;
  }

  /**
   * Internal executor for UTM commands
   */
  public async utmctl(args: string[]): Promise<string> {
    const { stdout } = await execFileAsync(`${this.utmAppPath}/Contents/MacOS/utmctl`, args);
    return stdout.trim();
  }

  /**
   * Start a VM by name using utmctl
   */
  public async startVM(name: string): Promise<void> {
    await this.utmctl(['start', name]);
  }

  /**
   * Request a graceful ACPI OS-level shutdown. Returns immediately.
   */
  public async requestShutdown(name: string): Promise<void> {
    await this.utmctl(['stop', '--request', name]);
  }

  /**
   * Stop a VM by name using utmctl.
   * If timeoutMs is positive, requests a graceful shutdown and polls until timeout.
   * If the VM is still running after timeout, or if timeoutMs <= 0, it force kills the VM.
   */
  public async stopVM(name: string, timeoutMs: number = 30000): Promise<void> {
    const isRunning = await this.isRunning(name);
    if (!isRunning) return;

    if (timeoutMs > 0) {
      await this.requestShutdown(name);

      const startTime = Date.now();
      while (Date.now() - startTime < timeoutMs) {
        if (!(await this.isRunning(name))) {
          return;
        }
        await new Promise(r => setTimeout(r, 2000));
      }
    }

    // Force kill if timeout was <= 0 or if graceful shutdown timed out
    await this.utmctl(['stop', '--kill', name]);
  }

  /**
   * Check if a VM is running
   */
  public async isRunning(name: string): Promise<boolean> {
    try {
      const status = await this.utmctl(['status', name]);
      return status.toLowerCase().includes('started');
    } catch {
      return false;
    }
  }

  /**
   * Dynamically locate the .utm package and inject the QMP configuration argument
   * securely using canonical Plist parsers so the QEMU boots it with QMP bound to the port.
   */
  public enableQMP(vmName: string, port: number = 4444): void {
    // Standard UTM container path on macOS
    const vmDir = path.join(os.homedir(), 'Library', 'Containers', 'com.utmapp.UTM', 'Data', 'Documents', `${vmName}.utm`);
    const plistPath = path.join(vmDir, 'config.plist');

    if (!fs.existsSync(plistPath)) {
      throw new Error(`Could not locate config.plist for VM '${vmName}' at ${plistPath}`);
    }

    const configXml = fs.readFileSync(plistPath, 'utf8');

    // Parse using the canonical plist engine into an arbitrary JS object
    const parsedData: any = plist.parse(configXml);

    if (!parsedData.QEMU) {
      parsedData.QEMU = {};
    }

    if (!parsedData.QEMU.AdditionalArguments) {
      parsedData.QEMU.AdditionalArguments = [];
    }

    const args: string[] = parsedData.QEMU.AdditionalArguments;
    const qmpArgStr = `tcp:127.0.0.1:${port},server,nowait`;

    // Overwrite existing QMP declaration dynamically if it physically exists to avoid dual-port clashing
    const qmpFlagIndex = args.indexOf('-qmp');

    if (qmpFlagIndex !== -1) {
      // Exists: Just update the immediately following string representing the port configuration
      args[qmpFlagIndex + 1] = qmpArgStr;
    } else {
      // New insertion
      args.push('-qmp', qmpArgStr);
    }

    // Safely re-serialize
    const newConfigXml = plist.build(parsedData);
    fs.writeFileSync(plistPath, newConfigXml, 'utf8');
  }
}
