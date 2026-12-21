const gtfsHelper = require('../helper/gtfs')
const stationsHelper = require('../helper/stations')
const departureHafasHelper = require('../helper/departure_hafas')
const departureHelper = require('../helper/departure')

exports.handlePotentialStation = function (bot, msg, match, contextResolver) {
  gtfsHelper.fetchAllStops().then(data => {
    return stationsHelper.getMatchingStations(data, match[0], contextResolver)
  }).then(stations => stationsHelper.handleMatchingStations(bot, msg, stations, match[0], handleMatchingStation))
  .catch(err => {
    console.error('Station handler error:', err)
    bot.sendMessage(msg.chat.id, 'Fehler: ' + err.message)
  })
}

function handleMatchingStation (bot, msg, station) {
  if(station.mappedStations && station.mappedStations.length > 0) {
    handleMultipleMatchingStations(bot, msg, station)
  } else {
    handleSingleMatchingStation(bot, msg, station)
  }
}
exports.handleMatchingStation = handleMatchingStation

function handleSingleMatchingStation (bot, msg, station) {
  departureHelper.getDeparturesForStation(bot, msg, station)
}

function handleMultipleMatchingStations (bot, msg, station) {
  const calls = collectDepartureCalls(bot, msg, station.mappedStations)
  Promise.all(calls).then(departureLists => {
    const departures = flatMapDepartureLists (departureLists)
    departureHelper.handleDeparture(bot, msg, station, departures)
  }).catch(function(error) { 
    bot.sendMessage(msg.chat.id, 'Fehler ' + error.message)
  })
}

function collectDepartureCalls (bot, msg, stations) {
  const calls = []
  stations.forEach(station => {
    calls.push(departureHafasHelper.getDeparturesForStationPromise(bot, msg, station)
      .catch(() => []))
  })
  return calls
}

function flatMapDepartureLists (departureLists) {
  const departures = []
  departureLists.forEach(departureList => {
    departureList.forEach(departure => {
      if (!departures.includes(departure)) {
        departures.push(departure)
      }
    })
  })
  return departures
}