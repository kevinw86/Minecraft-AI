
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder')

const { GoalFollow } = goals

function registerMovement(bot) {

    // Enable Pathfinder
    bot.loadPlugin(pathfinder)

    // Configure movement after joining
    bot.once('spawn', () => {
        const movements = new Movements(bot)

        bot.pathfinder.setMovements(movements)

        console.log('[MOVEMENT] Pathfinder enabled!')
    })

    // Listen for Minecraft chat commands
    bot.on('chat', (username, message) => {

        // Ignore messages from the bot itself
        if (username === bot.username) return

        const command = message.trim().toLowerCase()

        // FOLLOW COMMAND
        if (command === 'follow me') {

            const player = bot.players[username]

            if (!player || !player.entity) {
                bot.chat("I can't see you!")
                return
            }

            bot.pathfinder.setGoal(
                new GoalFollow(player.entity, 2),
                true
            )

            bot.chat(`Okay ${username}, I'll follow you!`)

            console.log(`[MOVEMENT] Following ${username}`)
        }

        // STOP COMMAND
        else if (command === 'stop') {

            bot.pathfinder.setGoal(null)

            bot.chat('Okay, I will stop.')

            console.log('[MOVEMENT] Stopped following.')
        }
    })
}

module.exports = registerMovement
