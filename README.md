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
  await client.connect();

  const agent = new VMAgent(client);
  const stealth = new HumanStealth(agent);

  // Take an instant raw framebuffer screenshot
  await agent.takeScreenshot('/tmp/vision_input.png');

  // Defeat a Slider CAPTCHA using organic mathematical curves
  await stealth.stealthDrag(300, 0, 25, 1.5);
})();
```
