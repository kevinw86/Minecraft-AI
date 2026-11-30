
require('dotenv').config()

const mineflayer = require('mineflayer')

const registerMovement = require('./minecraft/movement')
const registerActions = require('./minecraft/actions')
const registerBrain = require('./ai/brain')

// Check that the Groq API key exists.
if (!process.env.GROQ_API_KEY) {
    console.error('[ERROR] GROQ_API_KEY is missing from .env')
    process.exit(1)
}

// Create Minecraft bot.
const bot = mineflayer.createBot({
    host: '127.0.0.1',
    port: 25565,
    username: 'AIBot',
    auth: 'offline',
    version: '1.21.11'
})

// Register bot systems.
registerMovement(bot)

const actions = registerActions(bot)
registerBrain(bot, actions)

// When bot joins.
bot.once('spawn', () => {
    console.log('==========================')
    console.log('AI BOT CONNECTED!')
    console.log('Username:', bot.username)
    console.log('Minecraft Version: 1.21.11')
    console.log('AI: Groq GPT-OSS 20B')
    console.log('==========================')

    bot.chat('My AI brain is online! Give me a task.')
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
