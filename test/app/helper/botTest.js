/* eslint no-underscore-dangle: ["error", { "allow": ["__get__", "__set__"] }] */
const expect = require('chai').expect;
const sinon = require('sinon');
const rewire = require('rewire');
const sut = rewire('../../../app/helper/bot');
const createBot = sut.createBot;
const getTelegramToken = sut.__get__('getTelegramToken')

describe('test bot creation', () => {
  const myPredefinedToken = 'myPredefinedToken'

  describe('test createBot', () => {

    it('should create bot with config token from env and start polling', () => {
      sut.__set__('telegramToken', 'myPredefinedToken')
      const startPollingStub = sinon.stub().resolves()
      function BotStub(token) {
        this.token = token
        this.api = {}
        this.startPolling = startPollingStub
        this.use = sinon.stub().returnsThis()
      }
      sut.__set__('Bot', BotStub)
      const bot = createBot();
      expect(startPollingStub.calledOnce).to.equal(true)
      expect(bot.sendMessage).to.be.a('function')
      expect(bot.onText).to.be.a('function')
    });
  })

  describe('test getTelegramToken', () => {
    it('should return dummy token, when no env and file not readable', () => {
      expect(getTelegramToken('TELEGRAM_TOKEN', './tmp.js')).to.equal('dummyToken')
    });

    describe('test getTelegramToken with env token', () => {
      const myToken = 'myToken'

      beforeEach(() => {
        process.env['TELEGRAM_TOKEN'] = myToken
      })

      afterEach(() => {
        process.env['TELEGRAM_TOKEN'] = null
      })

      it('should return predefined token from env', () => {
        expect(getTelegramToken('TELEGRAM_TOKEN', './tmp.js')).to.equal(myToken)
      });
    })
  })
})