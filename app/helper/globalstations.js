const commonStationHelper = require('./commonstations')
const globalStations = []

exports.globalStationsLength = function () {
  return globalStations.length
}

exports.isEmpty = function () {
  return globalStations.length === 0
}

exports.getMatchingGlobalStations = function (stationName) {
  return commonStationHelper.getMatchingStations(globalStations, stationName)
}

exports.addGlobalStation = function (station) {
  if(!containedInGlobalStations(station)) {
    globalStations.push(station)
  }
}

function getGlobalStationIds() {
  return globalStations.map(globalStation => globalStation.id)
}

function containedInGlobalStations(station) {
  return getGlobalStationIds().indexOf(station.id) !== -1
}
exports.containedInGlobalStations = containedInGlobalStations;

exports.removeFromGlobalStations = function (station) {
  const index = globalStations.findIndex(s => s === station || s.name === station)
  if (index !== -1) {
    globalStations.splice(index, 1)
  }
}

function deleteGlobalStations() {
  globalStations.length = 0
}
exports.deleteGlobalStations = deleteGlobalStations

function removeKeyboard() {
  return {
    reply_markup: {
      remove_keyboard: true
    }
  }
}
exports.removeKeyboard = removeKeyboard

exports.globalStationsAsKeyboard = function () {
  return {
    reply_markup: {
      keyboard: commonStationHelper.transformToSelectableStationNames(globalStations),
      resize_keyboard: true
    }
  }
}
