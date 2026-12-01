
const readline = require('readline')

function startTerminal(bot, movement, brain, output) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        prompt: '> '
    })

    rl.on('line', line => {
        const command = line.trim()

        if (!command) {
            rl.prompt()
            return
        }

        const lower = command.toLowerCase()

        if (lower === 'exit' || lower === 'quit') {
            console.log('[INFO] Exiting terminal mode. Goodbye!')
            rl.close()
            return
        }

        // Movement commands go directly to the movement module.
        if (lower === 'follow me' || lower === 'stop') {
            movement.handleCommand(lower, 'You')
            rl.prompt()
            return
        }

        // Everything else goes to the AI brain.
        brain.handleCommand(command, 'You')
        rl.prompt()
    })

    rl.on('close', () => {
        console.log('[INFO] Terminal closed.')
    })
}

module.exports = startTerminal
