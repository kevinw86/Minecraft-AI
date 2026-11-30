
const mineflayer = require('mineflayer')

const registerMovement = require('./minecraft/movement')
const registerActions = require('./minecraft/actions')

// Create Minecraft bot
const bot = mineflayer.createBot({
    host: '127.0.0.1',
    port: 25565,
    username: 'AIBot',
    auth: 'offline',
    version: '1.21.11'
})

// Register bot systems
registerMovement(bot)
registerActions(bot)

// When bot joins
bot.once('spawn', () => {
    console.log('==========================')
    console.log('AI BOT CONNECTED!')
    console.log('Username:', bot.username)
    console.log('Minecraft Version: 1.21.11')
    console.log('==========================')

    bot.chat('I am ready! Give me a task.')
})

// Display Minecraft chat
bot.on('messagestr', (message) => {
    console.log('[Minecraft]', message)
})

// Handle errors
bot.on('error', (error) => {
    console.log('[ERROR]', error)
})

// Handle disconnection
bot.on('end', () => {
    console.log('[DISCONNECTED] Bot disconnected.')
})

// Handle kicks
bot.on('kicked', (reason) => {
    console.log('[KICKED]', reason)
})
