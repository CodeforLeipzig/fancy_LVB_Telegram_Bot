/* eslint no-underscore-dangle: ["error", { "allow": ["__get__", "__set__"] }] */
const expect = require('chai').expect;
const sinon = require('sinon');
const rewire = require('rewire');
const sut = rewire('../../../app/helper/gtfs.js');

describe('test helper module gtfs', () => {
  const graphqlURL = 'https://gtfs.codeforleipzig.de/otp/routers/default/index/graphql'

  describe('test fetchAllStops', () => {
    const gtfsCacheStub = {
      get: () => null,
      set: () => null
    }
    var bot = null;
    var msg = null;
    const myChatId = 'myChatId';

    beforeEach(() => {
      sut.__set__('gtfsCache', gtfsCacheStub)
      bot = {
        sendMessage: () => null
      };
      msg = {
        chat: {
          id: myChatId
        }
      };
    })

    afterEach(() => {
      sinon.restore()
    })

    it('when cache empty, graphql stops are mapped and set to cache before result is returned', (done) => {
      const graphqlStops = [{ gtfsId: '1:de:1', name: 'Stop A', lat: 1, lon: 2 }]
      const mappedStops = [{ id: '1:de:1', name: 'Stop A', lat: 1, lon: 2 }]
      const fetchFake = sinon.fake.resolves({ json: () => ({ data: { stops: graphqlStops } }) })
      sut.__set__('fetch', fetchFake)

      const gtfsCacheGetStub = sinon.stub(gtfsCacheStub, 'get')
      const gtfsCacheSetSpy = sinon.spy(gtfsCacheStub, 'set')

      const result = sut.fetchAllStops(bot, msg)

      result.then((content) => {
        expect(content).to.deep.equal(mappedStops);
        assertGetterSetterInteractions(gtfsCacheGetStub, gtfsCacheSetSpy, fetchFake, mappedStops)
        done();
      });
    })

    it('when cache not empty, cache content is returned directly', (done) => {
      const cachedStops = [{ id: '1:de:1', name: 'Stop A' }]
      const fetchFake = sinon.fake.resolves({ json: () => ({ data: { stops: [] } }) })
      sut.__set__('fetch', fetchFake)

      const gtfsCacheGetStub = sinon.stub(gtfsCacheStub, 'get')
      gtfsCacheGetStub.returns(cachedStops)

      const result = sut.fetchAllStops(bot, msg)

      result.then((content) => {
        expect(content).to.equal(cachedStops);
        assertCacheGetInteraction(gtfsCacheGetStub)
        expect(fetchFake.getCall(0)).to.be.null
        done();
      });
    })

    it('when cache empty, and fetch rejects, empty list is returned', () => {
      const fetchFake = sinon.fake.rejects(new Error())
      sut.__set__('fetch', fetchFake)

      const gtfsCacheGetStub = sinon.stub(gtfsCacheStub, 'get')

      const result = sut.fetchAllStops(bot, msg)

      // instead of using done(), returning promise
      return result.then((content) => {
        expect(content).to.be.empty;
        assertCacheGetInteraction(gtfsCacheGetStub)
        assertFetchInteraction(fetchFake)
      });
    })
  });

  function assertGetterSetterInteractions(gtfsCacheGetStub, gtfsCacheSetSpy, fetchFake,
      mappedStops) {
    assertCacheGetInteraction(gtfsCacheGetStub)
    assertFetchInteraction(fetchFake)
    assertCacheSetInteraction(gtfsCacheSetSpy, mappedStops)
  }

  function assertCacheGetInteraction(gtfsCacheGetStub) {
    const cacheCall1 = gtfsCacheGetStub.getCall(0);
    expect(cacheCall1.args[0]).to.equal('stops');
  }

  function assertFetchInteraction(fetchFake) {
    const fetchCall = fetchFake.getCall(0);
    expect(fetchCall.args[0]).to.equal(graphqlURL);
    const body = JSON.parse(fetchCall.args[1].body);
    expect(body.query).to.contain('stops');
  }

  function assertCacheSetInteraction(gtfsCacheSetSpy, mappedStops) {
    const cacheCall2 = gtfsCacheSetSpy.getCall(0);
    expect(cacheCall2.args[0]).to.equal('stops');
    expect(cacheCall2.args[1]).to.deep.equal(mappedStops);
  }
});
