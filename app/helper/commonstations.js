const stationMerger = require('./station_merger')

exports.normalizeStationId = function (stationId) {
  if (stationId.startsWith('1:')) {
    return stationId.substring(4)
  }
  return stationId
}

exports.normalizeStationName = function (station) {
  if (station.name.startsWith('Leipzig,')) {
    return station.name.substring(9)
  } else if (station.name.startsWith('Leipzig-')
      || station.name.startsWith('Leipzig ')) {
    return station.name.substring(8)
  }
  return station.name
}

exports.getMatchingStations = function (stations, charSequence, contextResolver = () => true) {
  const matches = withCompositeStations(stations)
    .filter(stop => stationIncludesStringInName(stop, charSequence))
    .filter(stop => contextResolver(stop))
  const exact = matches.filter(stop =>
    exports.normalizeStationName(stop).toLowerCase() === String(charSequence).trim().toLowerCase())
  return exact.length > 0 ? exact : matches
}

function withCompositeStations(stations) {
  const allStations = []
  stations.forEach(st => allStations.push(st))
  stationMerger.getCompositeStations().forEach(st => allStations.push(st))
  return removeDuplicateStations(allStations)
}

function removeDuplicateStations(stations) {
  const allStations = []
  const allMappedStations = []
  stations.forEach(station => {
    if(station.mappedStations && station.mappedStations.length > 0) {
      station.mappedStations.forEach(ms => {
        if (!allMappedStations.includes(ms.id)) {
          allMappedStations.push(ms.id)
        }        
      })
    }
  })
  stations.forEach(station => {
    if ((station.mappedStations && station.mappedStations.length > 0) 
        || !allMappedStations.includes(station.id)) {
      allStations.push(station)
    }
  })
  return allStations
}

function stationIncludesStringInName (station, charSequence) {
  const queryWords = tokenize(charSequence)
  if (queryWords.length === 0) {
    return false
  }
  const nameText = station.name.toLowerCase()
  const nameWords = tokenize(station.name)
  return queryWords.every(queryWord =>
    nameText.includes(queryWord) ||
    nameWords.some(nameWord => fuzzyWordEquals(queryWord, nameWord))
  )
}

function tokenize (text) {
  return String(text).toLowerCase().split(/[^a-z0-9äöüß]+/).filter(word => word.length > 0)
}

function fuzzyWordEquals (a, b) {
  if (a === b) {
    return true
  }
  // inflections and compounds: "connewitzer" matches "connewitz"
  if (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a))) {
    return true
  }
  const maxDistance = a.length >= 6 ? 2 : 1
  return levenshteinDistance(a, b) <= maxDistance
}

function levenshteinDistance (a, b) {
  const previous = []
  for (let j = 0; j <= b.length; j++) {
    previous[j] = j
  }
  for (let i = 1; i <= a.length; i++) {
    let last = previous[0]
    previous[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = previous[j]
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        last + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
      last = current
    }
  }
  return previous[b.length]
}

exports.transformToSelectableStationNames = function (stations) {
  if(stations.length === 0) {
    return [[]]
  }
  return stations.map(station => {
    return [{ text: station.name, callback_data: station.id }];
  });
}
