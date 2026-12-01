
require('dotenv').config()

const readline = require('readline')

const mineflayer = require('mineflayer')

const registerMovement = require('./Minecraft/movement')
const registerActions = require('./Minecraft/actions')
const registerBrain = require('./AI/brain')
const startTerminal = require('./terminal')

// Check that the Groq API key exists.
if (!process.env.GROQ_API_KEY) {
    console.error('[ERROR] GROQ_API_KEY is missing from .env')
    process.exit(1)
}

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
})

function showMenu() {
    console.log('=================================')
    console.log('       MINECRAFT AI BOT')
    console.log('=================================')
    console.log()
    console.log('Select communication mode:')
    console.log()
    console.log('[1] Minecraft Chat Mode')
    console.log('[2] Terminal Mode')
    console.log()
}

function askChoice() {
    return new Promise(resolve => {
        rl.question('Enter your choice: ', choice => {
            resolve(choice.trim())
        })
    })
}

async function main() {
    showMenu()

    const choice = await askChoice()
    rl.close()

    let mode = 'chat'

    if (choice === '2') {
        mode = 'terminal'
        console.log('[INFO] Terminal Mode selected.')
    } else if (choice === '1') {
        console.log('[INFO] Minecraft Chat Mode selected.')
    } else {
        console.log('[INFO] Invalid choice. Defaulting to Minecraft Chat Mode.')
    }

    console.log('[INFO] Connecting to Minecraft...')

    const bot = mineflayer.createBot({
        host: '127.0.0.1',
        port: 25565,
        username: 'Lebron',
        auth: 'offline',
        version: '1.21.11'
    })

    // Routes text to the right place based on the selected mode.
    // Chat Mode:   sent to Minecraft chat.
    // Terminal Mode: printed to the terminal.
    const output = text => {
        if (mode === 'terminal') {
            console.log(text)
        } else {
            bot.chat(text)
        }
    }

    const actions = registerActions(bot, { output })
    const movement = registerMovement(bot, { output })
    const brain = registerBrain(bot, actions, { output })

    // When bot joins.
    bot.once('spawn', () => {
        console.log('==========================')
        console.log('AI BOT CONNECTED!')
        console.log('Username:', bot.username)
        console.log('Minecraft Version: 1.21.11')
        console.log('AI: Groq GPT-OSS 20B')
        console.log('==========================')

        if (mode === 'chat') {
            output('My AI brain is online! Give me a task.')
        } else {
            console.log('You can now type commands.')
            startTerminal(bot, movement, brain, output)
        }
    })

    // Display Minecraft chat.
    bot.on('messagestr', message => {
        console.log('[Minecraft]', message)
    })

    // Handle errors.
    bot.on('error', error => {
        console.log('[ERROR]', error)
    })

    // Handle disconnection.
    bot.on('end', () => {
        console.log('[DISCONNECTED] Bot disconnected.')
    })

    // Handle kicks.
    bot.on('kicked', reason => {
        console.log('[KICKED]', reason)
    })
}

main()
