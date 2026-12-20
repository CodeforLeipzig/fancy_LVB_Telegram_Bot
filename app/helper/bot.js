const { Bot } = require('node-telegram-bot-api')
const telegramToken = getTelegramToken('TELEGRAM_TOKEN', '../../config/config')

// Create a bot that uses 'polling' to fetch new updates
exports.createBot = function () {
  const bot = new Bot(telegramToken)
  bot.startPolling().catch(err => console.error('Polling error:', err))
  return wrapBot(bot)
}

// Expose the small node-telegram-bot-api 0.x style surface the handlers use
// on top of the v2 Bot (v2 routes everything through middleware + Context).
function wrapBot (bot) {
  const api = bot.api
  return {
    sendMessage: (chatId, text, extra) => api.sendMessage({ chat_id: chatId, text, ...extra }),
    sendDocument: (chatId, document, extra) => api.sendDocument({ chat_id: chatId, document, ...extra }),
    sendChatAction: (chatId, action) => api.sendChatAction({ chat_id: chatId, action }),
    answerCallbackQuery: (id, extra) => api.answerCallbackQuery({ callback_query_id: id, ...extra }),
    onText: (regex, cb) => bot.hears(regex, ctx => cb(ctx.message, ctx.match)),
    on: (kind, cb) => registerListener(bot, kind, cb, false),
    once: (kind, cb) => registerListener(bot, kind, cb, true)
  }
}

function registerListener (bot, kind, cb, once) {
  if (kind === 'location') {
    bot.on('message', ctx => {
      if (ctx.message && ctx.message.location) cb(ctx.message)
    })
    return
  }
  let fired = false
  bot.on(kind, ctx => {
    if (once) {
      if (fired) return
      fired = true
    }
    cb(ctx[kind])
  })
}

function getTelegramToken(envParam, file) {
  try {
    return process.env[envParam] || require(file).TELEGRAM_TOKEN;
  } catch (error) {
    return 'dummyToken'
  }
}
