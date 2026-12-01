
const { goals } = require('mineflayer-pathfinder')
const { GoalFollow, GoalGetToBlock, GoalNear } = goals

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

function registerActions(bot, { output } = {}) {
    const send = output || (text => bot.chat(text))

    let busy = false

    async function runAction(name, action) {
        if (busy) {
            return 'I am already doing something. Please wait.'
        }

        busy = true

        try {
            console.log(`[ACTION] Starting: ${name}`)
            return await action()
        } catch (error) {
            console.log(`[ACTION ERROR] ${error.message}`)
            return `I could not complete the action: ${error.message}`
        } finally {
            bot.pathfinder.setGoal(null)
            busy = false
        }
    }

    // Get the quantity of each item in the inventory.
    function getInventory() {
        const items = bot.inventory.items()
        const inventory = {}

        for (const item of items) {
            inventory[item.name] = (inventory[item.name] || 0) + item.count
        }

        return Object.entries(inventory)
            .map(([name, amount]) => ({ name, amount }))
            .sort((a, b) => a.name.localeCompare(b.name))
    }

    // Move next to the player before dropping anything.
    async function moveToPlayer(username) {
        const player = bot.players[username]

        if (!player || !player.entity) {
            throw new Error(`I cannot see ${username}. Please come closer.`)
        }

        const target = player.entity

        send(`I am coming to you, ${username}.`)

        await bot.pathfinder.goto(
            new GoalNear(
                target.position.x,
                target.position.y,
                target.position.z,
                2
            )
        )

        if (!bot.players[username] || !bot.players[username].entity) {
            throw new Error('I lost sight of you.')
        }

        const currentPlayer = bot.players[username].entity

        if (
            currentPlayer.position.distanceTo(bot.entity.position) > 5
        ) {
            throw new Error('I could not get close enough to you.')
        }
    }

    // Collect nearby wood.
    async function collectWood(amount = 8) {
        return runAction('collect wood', async () => {
            const woodNames = /(_log|_wood|_stem|_hyphae)$/
            let collected = 0

            const axe = bot.inventory.items()
                .find(item => item.name.endsWith('_axe'))

            if (axe) await bot.equip(axe, 'hand')

            send('I am looking for trees!')

            for (let i = 0; i < amount; i++) {
                const block = bot.findBlock({
                    matching: block =>
                        block && woodNames.test(block.name),
                    maxDistance: 32
                })

                if (!block) break

                try {
                    await bot.pathfinder.goto(
                        new GoalGetToBlock(
                            block.position.x,
                            block.position.y,
                            block.position.z
                        )
                    )

                    await bot.dig(block)
                    collected++
                    await wait(500)
                } catch (error) {
                    console.log('[WOOD]', error.message)
                    break
                }
            }

            return `Finished collecting wood. I chopped ${collected} logs.`
        })
    }

    // Hunt a nearby animal.
    async function killAnimals() {
        return runAction('hunt animals', async () => {
            const animals = ['cow', 'pig', 'sheep', 'chicken']

            const target = bot.nearestEntity(entity =>
                entity &&
                animals.includes(entity.name) &&
                entity.position &&
                entity.position.distanceTo(bot.entity.position) < 32
            )

            if (!target) return 'I cannot find any nearby animals.'

            const sword = bot.inventory.items()
                .find(item => item.name.endsWith('_sword'))

            if (sword) await bot.equip(sword, 'hand')

            send(`I found a ${target.name}. Hunting now!`)
            bot.pathfinder.setGoal(new GoalFollow(target, 2), true)

            let attempts = 0

            while (
                bot.entities[target.id] &&
                target.position &&
                target.position.distanceTo(bot.entity.position) > 3 &&
                attempts < 80
            ) {
                await wait(250)
                attempts++
            }

            bot.pathfinder.setGoal(null)

            if (!bot.entities[target.id]) {
                return 'The animal is gone.'
            }

            for (let i = 0; i < 12; i++) {
                if (!bot.entities[target.id]) break

                if (target.position.distanceTo(bot.entity.position) > 4) {
                    break
                }

                bot.attack(target)
                await wait(650)
            }

            return 'Finished hunting!'
        })
    }

    // Craft an item.
    async function craftItem(itemName, requestedAmount = 1) {
        return runAction(`craft ${itemName}`, async () => {
            const itemInfo = bot.registry.itemsByName[itemName]

            if (!itemInfo) {
                return `I do not recognize ${itemName}.`
            }

            const table = bot.findBlock({
                matching: block => block.name === 'crafting_table',
                maxDistance: 4
            })

            const recipes = bot.recipesFor(
                itemInfo.id,
                null,
                1,
                table
            )

            if (!recipes.length) {
                return 'I cannot craft that item. Check my materials or place a crafting table nearby.'
            }

            const recipe = recipes[0]
            const outputCount = recipe.result.count || 1
            const craftCount = Math.ceil(requestedAmount / outputCount)

            try {
                await bot.craft(recipe, craftCount, table)
                return `Successfully crafted ${itemName}.`
            } catch (error) {
                console.log('[CRAFT ERROR]', error.message)
                return 'I could not craft that item. I may not have enough materials.'
            }
        })
    }

    // Drop a specific item next to the player.
    async function dropItem(itemName, amount = 'all', username) {
        return runAction(`deliver ${itemName}`, async () => {
            const matchingItems = bot.inventory.items()
                .filter(item => item.name === itemName)

            if (!matchingItems.length) {
                return `I do not have any ${itemName}.`
            }

            await moveToPlayer(username)

            let remaining = amount === 'all' ? Infinity : Number(amount)

            if (
                remaining !== Infinity &&
                (!Number.isInteger(remaining) || remaining <= 0)
            ) {
                return 'Please specify a valid amount.'
            }

            let dropped = 0

            for (const item of matchingItems) {
                if (remaining <= 0) break

                const quantity = Math.min(item.count, remaining)

                await bot.toss(item.type, item.metadata, quantity)

                dropped += quantity
                remaining -= quantity
                await wait(300)
            }

            return `I delivered ${dropped} ${itemName} to you.`
        })
    }

    // Drop every item in the inventory next to the player.
    async function dropAllItems(username) {
        return runAction('deliver all inventory', async () => {
            const items = bot.inventory.items()

            if (!items.length) {
                return 'My inventory is empty.'
            }

            await moveToPlayer(username)

            let dropped = 0

            // Use a snapshot because inventory changes after every toss.
            for (const item of items) {
                await bot.toss(item.type, item.metadata, item.count)
                dropped += item.count
                await wait(300)
            }

            return `I delivered all ${dropped} items to you.`
        })
    }

    console.log('[ACTIONS] Survival actions registered!')

    return {
        collectWood,
        killAnimals,
        craftItem,
        getInventory,
        dropItem,
        dropAllItems
    }
}

module.exports = registerActions
