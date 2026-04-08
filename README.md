# Stealth VNC MCP

This module provides a ubiquitous **Model Context Protocol (MCP)** server enabling autonomous AI models to directly pilot target OS environments visually and interactively using standard VNC/RFB graphical protocols.

Because the orchestration model bridges TCP packets directly into the native graphical payload over VNC ports, the target Sandbox environment perfectly preserves its airgap natively. The Sandbox physically receives biological pointing device interrupts functionally indistinguishable from genuine input, securing evasion against heavy enterprise WAFs (Canvas tracking, Fitts's Law timing, etc.).

## Installation & Deployment Overview

```bash
# Clone the repository dynamically into your isolated Ubuntu Agent Container
git clone <repository_url>
npm install

# Compile the TypeScripts natively!
npm run build
```

## Running the MCP Server
Standard LLM Orchestrator Agents (e.g. OpenClaw) interact natively with this plugin by managing Standard I/O processes sequentially.
Since each target VM utilizes an exclusive VNC socket dynamically, instantiate an independent tool session inherently isolating failure loops: 

```bash
# Explicitly boot the server binding onto your target Sandbox VNC address via TCP
node dist/mcp_server.js --host=192.168.1.100 --port=5900 --password=secret
```

### Architectural Sub-Components
If you wish to use the native physical hooks directly in Node without MCP wrappers:
```typescript
import { VNCClient } from './dist/VNCClient.js';
import { VMAgent } from './dist/VMAgent.js';
import { HumanStealth } from './dist/HumanStealth.js';

(async () => {
    const client = new VNCClient();
    await client.connect('127.0.0.1', 5900);

    const agent = new VMAgent(client);
    const stealth = new HumanStealth(agent);

    // Physically click the target via absolute coordinates natively dynamically tracking Fitts's Law 
    await stealth.stealthMoveTo(300, 250);
    await stealth.stealthClick('Left');

    // Sweep downwards safely utilizing structural mechanical pauses
    await stealth.stealthScrollMouse(20, 'down');

    // Extract Lossless PNG array bypassing structural local drive storage APIs!
    const buffer = await agent.takeScreenshot(); 
})();
```
