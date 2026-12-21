const NodeCache = require('node-cache')
const gtfsCache = new NodeCache();
const stopKey = "stops"
const moment = require('moment')

const GRAPHQL_URL = 'https://gtfs.codeforleipzig.de/otp/routers/default/index/graphql'

function gql (query) {
  return fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query })
  }).then(r => r.json()).then(res => {
    if (res.errors) throw new Error(res.errors[0].message || 'GraphQL error')
    return res.data
  })
}

exports.fetchAllStops = function(bot, msg) {
  const stops = gtfsCache.get(stopKey)
  if(stops) {
    return Promise.resolve(stops);
  }
  return gql('{ stops { gtfsId name lat lon } }')
    .then(data => {
      const retrievedStops = (data.stops || [])
        .filter(s => s.gtfsId)
        .map(s => ({ id: s.gtfsId, name: s.name, lat: s.lat, lon: s.lon }))
      gtfsCache.set(stopKey, retrievedStops)
      return retrievedStops
    })
    .catch(() => [])
}

exports.fetchDeparture = function(bot, msg, station) {
  const stopId = typeof station === 'string' ? station : station.id
  const stopName = typeof station === 'string' ? null : station.name
  return fetchDepartureById(stopId).then(departures => {
    if (departures) return departures
    // fallback: stale/composite ids may not exist on the feed — resolve by name
    if (!stopName) return []
    return exports.fetchAllStops().then(stops => {
      const byName = stops.find(s => s.name === stopName)
      return byName ? fetchDepartureById(byName.id) : []
    }).then(d => d || [])
  }).catch(() => [])
}

function fetchDepartureById (stopId) {
  const query = `{ stop(id: "${stopId}") { name stoptimesWithoutPatterns(numberOfDepartures: 150) {
    scheduledDeparture realtimeDeparture headsign trip { route { shortName } } } } }`
  return gql(query).then(data => {
    if (!data.stop) return null
    return transformToLvbLayout(data.stop.stoptimesWithoutPatterns || [])
  })
}

function transformToLvbLayout (stoptimes) {
  const today = moment().startOf('day')
  const now = moment()
  return stoptimes
    .map(st => {
      const scheduledMs = today.valueOf() + parseInt(st.scheduledDeparture, 10) * 1000
      const realtimeMs = st.realtimeDeparture != null
        ? today.valueOf() + parseInt(st.realtimeDeparture, 10) * 1000
        : scheduledMs
      return {
        line: {
          id: st.trip && st.trip.route ? String(st.trip.route.shortName) : '?',
          direction: st.headsign || ''
        },
        timetable: [{
          departure: moment(scheduledMs).local().toISOString(),
          departureDelay: realtimeMs - scheduledMs
        }]
      }
    })
    .filter(entry => moment(entry.timetable[0].departure).isSameOrAfter(now))
}
