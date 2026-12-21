const moment = require('moment')
const { createClient } = require('hafas-client')
const { profile } = require('hafas-client/p/insa')
const client = createClient(profile, 'fancy-lvbbot')

exports.fetchDeparture = function (bot, msg, station) {
  const hafasId = station.id.split(':').pop()
  return client.departures(hafasId, { results: 15, duration: 60, language: 'de' })
    .then(retrieved => transformToLvbLayout(retrieved.departures || []))
    .catch(() => [])
}

function transformToLvbLayout (retrievedDepartures) {
  const now = moment().unix() * 1000
  return retrievedDepartures.filter(dep => {
    const departureTimeInMs = moment(dep.when).unix() * 1000
    return departureTimeInMs >= now
  }).map(dep => {
    return {
      line: {
        id: dep.line ? dep.line.name : '?',
        direction: dep.direction || ''
      },
      timetable: [{
        departure: dep.plannedWhen,
        departureDelay: dep.delay ? dep.delay * 1000 : 0
      }]
    }
  })
}
