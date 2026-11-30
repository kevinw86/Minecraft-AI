# Minecraft AI Player

An autonomous Minecraft AI player built with **JavaScript, Mineflayer, and Groq AI**.

The goal of this project is to create an AI-controlled Minecraft player that can understand natural-language instructions, move around the world, collect resources, hunt animals, craft items, manage its inventory, and perform multiple tasks in sequence.

## Current Features

### 1. Minecraft Connection
- Connects to a local Minecraft Java Edition server.
- Uses Mineflayer to control the bot.
- Supports offline authentication for local testing.
- Can play in the same world as the main player.

### 2. Movement System
- Uses Mineflayer Pathfinder.
- Follows the player when instructed.
- Stops moving when requested.
- Navigates around obstacles.

### 3. Survival Actions
The bot can perform several basic survival activities:

- **Collect Wood:** Find nearby trees and chop logs.
- **Hunt Animals:** Find and attack nearby cows, pigs, sheep, and chickens.
- **Craft Items:** Craft items using available inventory materials.
- **Drop Items:** Drop specific items or selected quantities.

### 4. Groq AI Integration
Uses Groq API with the `openai/gpt-oss-20b` model as the AI brain.

The AI can:
- Understand natural-language instructions.
- Identify the appropriate Minecraft action.
- Convert instructions into structured JSON.
- Create multi-step task plans.
- Execute actions in the correct order.

### 5. Multi-Step Task Execution
The bot can understand instructions containing multiple tasks.

For example:

```text
Collect 10 oak logs, turn them into planks,
and craft a crafting table.
```

The AI converts the instruction into an ordered plan and executes each step sequentially.

### 6. Inventory Management
The bot can:
- Display its inventory.
- Show item names and quantities.
- Check how many of a particular item it has.
- Deliver a specified amount of an item to the player.
- Deliver all inventory items to the player.

Before delivering items, the bot uses Pathfinder to approach the player and drops the items nearby.

Inventory information is displayed in a single Minecraft chat message to avoid chat spam.

## Project Structure

```text
Minecraft-AI/
│
├── ai/
│   └── brain.js
│
├── minecraft/
│   ├── movement.js
│   └── actions.js
│
├── bot.js
│
├── .env
├── .gitignore
├── package.json
└── package-lock.json
```

### File Responsibilities

| File | Responsibility |
|---|---|
| `bot.js` | Creates the Minecraft bot and registers all systems. |
| `ai/brain.js` | Connects Groq AI, understands instructions, and creates task plans. |
| `minecraft/movement.js` | Handles player following and movement commands. |
| `minecraft/actions.js` | Contains survival actions, crafting, inventory, and item delivery. |
| `.env` | Stores the Groq API key. |
| `.gitignore` | Prevents private files and dependencies from being uploaded. |

## Requirements

- Windows 10 or 11
- Node.js and npm
- Minecraft Java Edition
- Lunar Client or another compatible Minecraft client
- A local Minecraft server
- Groq API key

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/Minecraft-AI.git
cd Minecraft-AI
```

### 2. Install Dependencies

```bash
npm install
```

The project uses these main packages:

- `mineflayer`
- `mineflayer-pathfinder`
- `groq-sdk`
- `dotenv`

### 3. Configure the Groq API

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key
```

Get an API key from:

https://console.groq.com/keys

### 4. Start the Minecraft Server

Start your local Minecraft server first.

For the current development setup, the server uses:

```text
Host: 127.0.0.1
Port: 25565
Version: 1.21.11
```

The server currently uses offline authentication for local testing.

**Security note:** Keep this offline-mode server private and bound to localhost. Do not expose it to the public internet.

### 5. Start the AI Bot

Open a terminal in the project directory:

```bash
node bot.js
```

Once connected, the bot will announce that its AI brain is online.

## Example Commands

You can communicate with the bot through Minecraft chat.

| Instruction | Expected Behavior |
|---|---|
| `Hello bot` | Responds conversationally. |
| `Follow me` | Follows the player. |
| `Stop` | Stops moving. |
| `Collect 10 oak logs` | Searches for and chops logs. |
| `Hunt some animals` | Hunts a nearby animal. |
| `Craft 4 sticks` | Crafts sticks. |
| `Show me your inventory` | Displays item names and quantities. |
| `How many diamonds do you have?` | Reports the diamond quantity. |
| `Drop 10 oak logs to me` | Approaches the player and delivers 10 logs. |
| `Drop all` | Approaches the player and delivers all inventory items. |

## Current Architecture

The project uses three main systems:

**1. AI Brain**

Groq interprets the player's natural-language instruction and converts it into a structured action plan.

**2. Minecraft Action System**

The action system executes predefined functions such as collecting wood, hunting, crafting, and dropping items.

**3. Movement System**

Pathfinder handles navigation, following players, and approaching targets.

The AI does not directly execute generated JavaScript code. It selects from predefined actions that are implemented in the project.

## Current Limitations

The project is still under development.

Current limitations include:

- The AI can plan multiple actions, but it does not yet automatically repair failed plans.
- The bot does not yet have persistent long-term memory.
- Resource gathering is limited to nearby blocks.
- Hunting is limited to basic passive animals.
- Crafting depends on available materials and crafting-table requirements.
- Item delivery requires the player to be visible to the bot.
- The AI currently supports a limited set of predefined actions.

## Future Development

Planned improvements include:

- Better understanding of complex Minecraft instructions.
- Checking inventory and world conditions before making decisions.
- Automatically adjusting plans when an action fails.
- Mining stone, ores, and other resources.
- Building structures from instructions.
- Farming and food management.
- More advanced combat and survival behavior.
- Long-term memory and player preferences.
- More autonomous exploration and decision-making.

## Technologies Used

- **JavaScript** – Main programming language.
- **Node.js** – Runtime environment.
- **Mineflayer** – Minecraft bot framework.
- **Mineflayer Pathfinder** – Navigation and movement.
- **Groq API** – AI reasoning and task planning.
- **GPT-OSS 20B** – Language model.

## Project Status

**Current milestone: Basic AI-controlled Minecraft survival player completed.**

The bot can connect to Minecraft, understand natural-language instructions, perform survival actions, execute multi-step plans, inspect its inventory, and deliver items to the player.

More advanced autonomous behavior is still in development.
