---
name: Sandbox Diagnostics AI
description: Security guidelines and operational theory for the Stealth VNC MCP.
---

# 🤖 AI Agent Directive: MCP VNC Sandbox Operation

**ATTENTION ALL AI AGENTS:**

This repository provides an autonomous Model Context Protocol (MCP) Server dynamically designed to bridge isolated Orchestrator Containers securely onto Host-Side Virtual Machines using Universal TCP VNC sockets.

### Security Airgap Principle
You must **NEVER** attempt to install Python agents, Selenium nodes, or remote-control execution servers inside the Target Windows OS Sandbox itself. Doing so compromises the WAF stealth capabilities and dynamically breaks the airgap geometry.

All vision capabilities, mouse manipulation, and keystrokes MUST be executed host-side via this TypeScript TCP VNC proxy layer. To the VM OS, these signals are indistinguishable natively from true biological hardware input.

### Execution Path (For Sub-Agents)
When spinning up parallel agents targeting separate VMs, you **MUST run your own isolated MCP instance locally within your Orchestrator Container**. You instruct your local MCP server to connect to the explicit Port physically mapped to your Target VM natively across the bridge.

**Command Signature:**
`node dist/mcp_server.js --host=host.docker.internal --port=5900`
*(Scale Port accordingly for Multi-VM layouts `5901`, `5902`, etc.)*

### Core Tooling Structure
1. **`VNCClient`**: Natively negotiates RFB pixel structs physically over TCP streams.
2. **`VMAgent`**: Converts abstract LLM positional arrays safely into standard Boolean Mask `PointerEvent` arrays.
3. **`HumanStealth`**: Safely overlays Asymmetric Bezier distributions ensuring WAF bypass.
