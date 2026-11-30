
const { goals } = require('mineflayer-pathfinder')

const { GoalNear, GoalFollow, GoalGetToBlock } = goals

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms))

function registerActions(bot) {

    let busy = false

    // Count items in the bot's inventory
    function countInventory(itemName) {
        return bot.inventory.items()
            .filter(item => item.name === itemName)
            .reduce((total, item) => total + item.count, 0)
    }

    // Find and chop nearby tree logs
    async function collectWood() {
        const woodNames = /(_log|_wood|_stem|_hyphae)$/

        let collected = 0

        // Equip an axe if available
        const axe = bot.inventory.items()
            .find(item => item.name.endsWith('_axe'))

        if (axe) {
            await bot.equip(axe, 'hand')
        }

        bot.chat('I am looking for trees!')

        for (let i = 0; i < 8; i++) {

            const block = bot.findBlock({
                matching: block =>
                    block && woodNames.test(block.name),
                maxDistance: 32
            })

            if (!block) {
                bot.chat('I cannot find any more nearby trees.')
                break
            }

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

                await wait(800)

            } catch (error) {
                console.log('[WOOD]', error.message)
                break
            }
        }

        bot.pathfinder.setGoal(null)

        bot.chat(`Finished chopping. Chopped ${collected} logs.`)
    }

    // Hunt the nearest passive animal
    async function killAnimals() {

        const animals = [
            'cow',
            'pig',
            'sheep',
            'chicken'
        ]

        const target = bot.nearestEntity(entity =>
            entity &&
            animals.includes(entity.name) &&
            entity.position &&
            entity.position.distanceTo(bot.entity.position) < 32
        )

        if (!target) {
            bot.chat('I cannot find any nearby animals.')
            return
        }

        // Equip a sword if available
        const sword = bot.inventory.items()
            .find(item => item.name.endsWith('_sword'))

        if (sword) {
            await bot.equip(sword, 'hand')
        }

        bot.chat(`I found a ${target.name}. Hunting now!`)

        // Follow the animal until close enough
        bot.pathfinder.setGoal(new GoalFollow(target, 2), true)

        let attempts = 0

        while (
            bot.entities[target.id] &&
            target.isValid &&
            target.position.distanceTo(bot.entity.position) > 3 &&
            attempts < 80
        ) {
            await wait(250)
            attempts++
        }

        bot.pathfinder.setGoal(null)

        if (!bot.entities[target.id]) {
            bot.chat('The animal is gone.')
            return
        }

        // Attack the animal
        for (let i = 0; i < 12; i++) {

            if (!bot.entities[target.id]) break

            if (target.position.distanceTo(bot.entity.position) > 4) {
                break
            }

            bot.attack(target)
            await wait(650)
        }

        bot.chat('Finished hunting!')
    }

    // Craft an item from available inventory materials
    async function craftItem(itemName, requestedAmount = 1) {

        const itemInfo = bot.registry.itemsByName[itemName]

        if (!itemInfo) {
            bot.chat(`I do not recognize the item ${itemName}.`)
            return
        }

        // Find a nearby crafting table, if available
        const table = bot.findBlock({
            matching: block => block.name === 'crafting_table',
            maxDistance: 4
        })

        // Look for a recipe
        const recipes = bot.recipesFor(
            itemInfo.id,
            null,
            1,
            table
        )

        if (!recipes.length) {
            bot.chat(
                'I cannot craft that item. Check my materials or place a crafting table nearby.'
            )
            return
        }

        const recipe = recipes[0]

        // Calculate how many crafting operations are needed
        const outputCount = recipe.result.count || 1

        const craftCount = Math.ceil(
            requestedAmount / outputCount
        )

        try {
            await bot.craft(recipe, craftCount, table)

            bot.chat(`Successfully crafted ${itemName}!`)

            console.log(`[CRAFT] Crafted ${itemName}`)

        } catch (error) {
            console.log('[CRAFT ERROR]', error.message)

            bot.chat(
                'I cannot craft this item. I may not have enough materials.'
            )
        }
    }

    // Drop a specified item from inventory
    async function dropItem(itemName, amount = 'all') {

        const matchingItems = bot.inventory.items()
            .filter(item => item.name === itemName)

        if (!matchingItems.length) {
            bot.chat(`I do not have any ${itemName}.`)
            return
        }

        let remaining = amount === 'all'
            ? Infinity
            : Number(amount)

        if (!Number.isInteger(remaining) || remaining <= 0) {
            bot.chat('Please specify a valid amount.')
            return
        }

        let dropped = 0

        for (const item of matchingItems) {

            if (remaining <= 0) break

            const quantity = Math.min(item.count, remaining)

            await bot.toss(
                item.type,
                item.metadata,
                quantity
            )

            dropped += quantity

            remaining -= quantity
        }

        bot.chat(`Dropped ${dropped} ${itemName}.`)
    }

    // Listen for player commands
    bot.on('chat', async (username, message) => {

        if (username === bot.username) return

        const command = message.trim().toLowerCase()

        // These commands are handled by movement.js
        if (command === 'follow me' || command === 'stop') return

        // Prevent multiple actions from running simultaneously
        if (busy) {
            bot.chat('I am busy! Please wait until I finish.')
            return
        }

        busy = true

        try {

            if (command === 'wood' || command === 'get wood') {
                await collectWood()
            }

            else if (
                command === 'kill animals' ||
                command === 'hunt'
            ) {
                await killAnimals()
            }

            else if (command.startsWith('craft ')) {

                const args = command.split(/\s+/)

                let amount = 1
                let itemName

                if (/^\d+$/.test(args[1])) {
                    amount = Number(args[1])
                    itemName = args.slice(2).join('_')
                } else {
                    itemName = args.slice(1).join('_')
                }

                if (!itemName || amount <= 0) {
                    bot.chat('Usage: craft 4 oak_planks')
                } else {
                    await craftItem(itemName, amount)
                }
            }

            else if (command.startsWith('drop ')) {

                const args = command.split(/\s+/)

                let amount = 'all'
                let itemName

                if (args[1] === 'all') {
                    itemName = args.slice(2).join('_')
                }

                else if (/^\d+$/.test(args[1])) {
                    amount = Number(args[1])
                    itemName = args.slice(2).join('_')
                }

                else {
                    itemName = args.slice(1).join('_')
                }

                if (!itemName) {
                    bot.chat('Usage: drop 10 oak_log')
                } else {
                    await dropItem(itemName, amount)
                }
            }

        } catch (error) {
            console.log('[ACTION ERROR]', error)
            bot.chat('Something went wrong while performing that action.')

        } finally {
            busy = false
        }
    })

    console.log('[ACTIONS] Survival actions registered!')
}

module.exports = registerActions
