# OpenClaw Sandbox Controller (TypeScript)

This module provides "God-Mode" manipulation of the OpenClaw nested hypervisor (UTM/QEMU) purely from the macOS Host using QMP (QEMU Machine Protocol).

Because the controller talks directly to the virtual motherboard rather than software running *inside* the Guest OS, the Windows sandbox remains completely untainted. This defeats advanced WAF Canvas/Driver checks (e.g., Cloudflare Turnstile).

## Usage
```typescript
import { QMPClient } from './QMPClient';
import { VMAgent } from './VMAgent';
import { HumanStealth } from './HumanStealth';

(async () => {
  const client = new QMPClient();
  
  // Listen for asynchronous VM lifecycle events
  client.on('SHUTDOWN', () => console.log('VM Shutting down!'));
  
  await client.connect();

  const agent = new VMAgent(client);
  const stealth = new HumanStealth(agent);

  // Instantly type text (native QEMU speed)
  await agent.typeText('Hello World!');

  // Take an instant raw framebuffer screenshot directly into memory (uncompressed bypass)
  const visionBuffer = await agent.takeScreenshot({ format: 'ppm', returnBuffer: true });

  // Move mouse instantly via absolute positioning (Requires usb-tablet in VM)
  await agent.mouseMoveAbsolute(500, 500);

  // Defeat a Slider CAPTCHA using organic mathematical curves
  await stealth.stealthDrag(300, 0, 25, 1.5);
  
  // You can also naturally hover
  await stealth.stealthMouseMove(-100, 50, 20, 0.8);
})();
```
