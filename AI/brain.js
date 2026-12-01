
const Groq = require('groq-sdk')

function registerBrain(bot, actions, { output } = {}) {
    const groq = new Groq({
        apiKey: process.env.GROQ_API_KEY
    })

    let thinking = false

    // Keep recent conversation so the AI can understand follow-up commands.
    const conversationHistory = []

    const systemPrompt = `
You are the AI brain of a Minecraft survival bot.

Create an ordered plan from the player's message.

Available actions:
- collect_wood: collect nearby logs. Default amount: 8.
- hunt_animals: hunt a nearby cow, pig, sheep, or chicken.
- craft_item: craft a Minecraft item.
- inventory: show the complete inventory with item quantities.
- drop_item: deliver a specific item to the player.
- drop_all: deliver the entire inventory to the player.
- chat: respond conversationally.

Rules:
- Return no more than 6 steps.
- Execute actions in the order requested.
- Use valid Minecraft registry names, such as oak_log, oak_planks,
  stick, crafting_table, and stone_pickaxe.
- If the player says wood without specifying a type, use oak_log.
- For drop_item, use the exact item name.
- For drop_item, drop_all=true means drop every stack of that item.
- Use drop_all action when the player says "drop all" without
  specifying an item.
- If the player says "drop that", use recent conversation context
  to identify the item being discussed.
- If "that" does not clearly identify an item, ask the player.
- Never invent an item or an action.
- Keep replies short and friendly.
`

    async function createPlan(message) {
        const response = await groq.chat.completions.create({
            model: 'openai/gpt-oss-20b',

            messages: [
                { role: 'system', content: systemPrompt },
                ...conversationHistory,
                { role: 'user', content: message }
            ],

            response_format: {
                type: 'json_schema',
                json_schema: {
                    name: 'minecraft_task_plan',
                    strict: true,
                    schema: {
                        type: 'object',
                        properties: {
                            reply: { type: 'string' },
                            steps: {
                                type: 'array',
                                items: {
                                    type: 'object',
                                    properties: {
                                        action: {
                                            type: 'string',
                                            enum: [
                                                'collect_wood',
                                                'hunt_animals',
                                                'craft_item',
                                                'inventory',
                                                'drop_item',
                                                'drop_all',
                                                'chat'
                                            ]
                                        },
                                        item: { type: 'string' },
                                        amount: { type: 'integer' },
                                        drop_all: { type: 'boolean' }
                                    },
                                    required: [
                                        'action',
                                        'item',
                                        'amount',
                                        'drop_all'
                                    ],
                                    additionalProperties: false
                                }
                            }
                        },
                        required: ['reply', 'steps'],
                        additionalProperties: false
                    }
                }
            },

            temperature: 0.2,
            max_completion_tokens: 700
        })

        const content = response.choices[0].message.content

        if (!content) {
            throw new Error('Groq returned an empty plan.')
        }

        return JSON.parse(content)
    }

    async function executeStep(step, index, total, username) {
        console.log(
            `[AI] Step ${index + 1}/${total}: ${step.action}`
        )

        output(`Step ${index + 1}/${total}: ${step.action}`)

        switch (step.action) {
            case 'collect_wood': {
                const amount = Math.max(
                    1,
                    Math.min(32, step.amount || 8)
                )

                return await actions.collectWood(amount)
            }

            case 'hunt_animals':
                return await actions.killAnimals()

            case 'craft_item': {
                const item = step.item.trim().toLowerCase()

                const amount = Math.max(
                    1,
                    Math.min(64, step.amount || 1)
                )

                if (!bot.registry.itemsByName[item]) {
                    return `I do not recognize ${item}.`
                }

                return await actions.craftItem(item, amount)
            }

            case 'inventory': {
                const inventory = actions.getInventory()

                if (inventory.length === 0) {
                    output('My inventory is empty.')
                    return 'Inventory is empty.'
                }

                const inventoryText = inventory
                    .map(item => `${item.name}: ${item.amount}`)
                    .join(' | ')

                output(`Inventory: ${inventoryText}`)

                // Store the report so the AI can understand
                // follow-up commands such as "drop that".
                return 'Inventory report: ' +
                    inventory.map(item =>
                        `${item.amount} ${item.name}`
                    ).join(', ')
            }

            case 'drop_item': {
                const item = step.item.trim().toLowerCase()

                if (!bot.registry.itemsByName[item]) {
                    return `I do not recognize ${item}.`
                }

                const amount = step.drop_all
                    ? 'all'
                    : Math.max(1, Math.min(64, step.amount || 1))

                return await actions.dropItem(item, amount, username)
            }

            case 'drop_all':
                return await actions.dropAllItems(username)

            case 'chat':
                return step.item || 'I do not know how to do that yet.'

            default:
                return 'Unknown action.'
        }
    }

    async function handleCommand(command, username) {
        const cmd = command.trim()

        // Movement commands are handled by movement.js.
        if (
            ['follow me', 'stop'].includes(cmd.toLowerCase())
        ) {
            return
        }

        if (thinking) {
            output('I am already working on a task. Please wait!')
            return
        }

        thinking = true

        try {
            console.log(`[AI] Understanding: ${cmd}`)

            const plan = await createPlan(cmd)

            if (
                !Array.isArray(plan.steps) ||
                plan.steps.length > 6
            ) {
                throw new Error('Invalid or oversized task plan.')
            }

            console.log('[AI PLAN]', JSON.stringify(plan, null, 2))

            conversationHistory.push({
                role: 'user',
                content: cmd
            })

            if (plan.reply) {
                output(plan.reply.slice(0, 200))
            }

            if (plan.steps.length === 0) {
                conversationHistory.push({
                    role: 'assistant',
                    content: plan.reply || 'No action performed.'
                })
                return
            }

            let lastResult = ''

            for (let i = 0; i < plan.steps.length; i++) {
                const result = await executeStep(
                    plan.steps[i],
                    i,
                    plan.steps.length,
                    username
                )

                console.log('[AI RESULT]', result)

                if (result) {
                    lastResult = String(result)

                    if (
                        plan.steps[i].action !== 'inventory'
                    ) {
                        output(lastResult.slice(0, 200))
                    }
                }
            }

            output('Task finished!')

            conversationHistory.push({
                role: 'assistant',
                content: lastResult || 'Task completed.'
            })

            // Keep only the latest 10 messages.
            while (conversationHistory.length > 10) {
                conversationHistory.shift()
            }

        } catch (error) {
            console.log('[AI ERROR]', error)
            output('I had a problem completing your request.')
        } finally {
            thinking = false
        }
    }

    bot.on('chat', async (username, message) => {
        if (username === bot.username) return

        const command = message.trim()

        await handleCommand(command, username)
    })

    console.log('[AI] Inventory and delivery system registered!')

    return { handleCommand }
}

module.exports = registerBrain
