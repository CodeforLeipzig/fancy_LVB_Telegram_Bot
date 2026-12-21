const hafasHelper = require('./hafas')
const departureHelper = require('./departure')

exports.getDeparturesForStation = function (bot, msg, station) {
  hafasHelper.fetchDeparture(bot, msg, station).then(
    departures => departureHelper.handleDeparture(bot, msg, station, departures)
  ).catch(function (error) {
    bot.sendMessage(msg.chat.id, 'Fehler ' + error.message)
  })
}

exports.getDeparturesForStationPromise = function (bot, msg, station) {
  return hafasHelper.fetchDeparture(bot, msg, station)
}
