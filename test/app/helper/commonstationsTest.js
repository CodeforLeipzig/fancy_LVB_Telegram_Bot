const expect = require('chai').expect;
const { normalizeStationId, getMatchingStations } = require('../../../app/helper/commonstations');

describe('test common helper module stations', () => {

  describe('test normalizeStationId', () => {
    it('should trim prefix', () => {
      const normalized = normalizeStationId('1:006789')
      expect(normalized).to.be.not.undefined
      expect(normalized).to.be.equal('6789')
    });

    it('should leave id unchanged, when not having prefix', () => {
      const normalized = normalizeStationId('6789')
      expect(normalized).to.be.not.undefined
      expect(normalized).to.be.equal('6789')
    });
  });

  describe('test getMatchingStations fuzzy matching', () => {
    const stations = [
      { id: '1', name: 'Leipzig, Connewitz, Kreuz' },
      { id: '2', name: 'Leipzig, Connewitzer Straße' },
      { id: '3', name: 'Leipzig, Kreuzau' }
    ];

    it('should match inflected query word, e.g. Connewitzer Kreuz', () => {
      const result = getMatchingStations(stations, 'Connewitzer Kreuz')
      expect(result).to.deep.equal([stations[0]])
    });

    it('should match independent of word order', () => {
      const result = getMatchingStations(stations, 'Kreuz Connewitzer')
      expect(result).to.deep.equal([stations[0]])
    });

    it('should match with small typo in query word', () => {
      const result = getMatchingStations(stations, 'Connewitzr Kreuz')
      expect(result).to.deep.equal([stations[0]])
    });

    it('should still match plain substring queries', () => {
      const result = getMatchingStations(stations, 'Connewitzer Straße')
      expect(result).to.deep.equal([stations[1]])
    });

    it('should not match unrelated station', () => {
      expect(getMatchingStations(stations, 'Burgplatz')).to.be.empty
    });
  });
});