
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder')

const { GoalFollow } = goals

function registerMovement(bot, { output } = {}) {
    const send = output || (text => bot.chat(text))

    // Enable Pathfinder
    bot.loadPlugin(pathfinder)

    // Configure movement after joining
    bot.once('spawn', () => {
        const movements = new Movements(bot)

        bot.pathfinder.setMovements(movements)

        console.log('[MOVEMENT] Pathfinder enabled!')
    })

    function handleCommand(command, username) {
        const cmd = command.trim().toLowerCase()

        // FOLLOW COMMAND
        if (cmd === 'follow me') {

            const player = bot.players[username]

            if (!player || !player.entity) {
                send("I can't see you!")
                return
            }

            bot.pathfinder.setGoal(
                new GoalFollow(player.entity, 2),
                true
            )

            send(`Okay ${username}, I'll follow you!`)

            console.log(`[MOVEMENT] Following ${username}`)
        }

        // STOP COMMAND
        else if (cmd === 'stop') {

            bot.pathfinder.setGoal(null)

            send('Okay, I will stop.')

            console.log('[MOVEMENT] Stopped following.')
        }
    }

    // Listen for Minecraft chat commands
    bot.on('chat', (username, message) => {

        // Ignore messages from the bot itself
        if (username === bot.username) return

        handleCommand(message.trim(), username)
    })

    return { handleCommand }
}

module.exports = registerMovement
