
const mineflayer = require('mineflayer')
const registerMovement = require('./minecraft/movement')

// Create Minecraft bot
const bot = mineflayer.createBot({
    host: '127.0.0.1',
    port: 25565,
    username: 'AIBot',
    auth: 'offline',
    version: '1.21.11'
})

// Register movement system
registerMovement(bot)

// When bot joins
bot.once('spawn', () => {
    console.log('==========================')
    console.log('AI BOT CONNECTED!')
    console.log('Username:', bot.username)
    console.log('==========================')

    bot.chat('Hello! I am your AI bot.')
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
