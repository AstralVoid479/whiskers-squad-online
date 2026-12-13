/* Whisker Squad Online client adapter. Load Socket.IO client before this file. */
(() => {
  'use strict';
  class WhiskerOnlineClient extends EventTarget {
    constructor(url = location.origin) {
      super(); this.url = url; this.socket = null; this.room = null; this.playerId = null; this.latestState = null;
    }
    connect() {
      if (this.socket?.connected) return Promise.resolve(this);
      if (typeof io !== 'function') return Promise.reject(new Error('Brak biblioteki Socket.IO client.'));
      return new Promise((resolve, reject) => {
        const socket = io(this.url, { transports: ['websocket', 'polling'] });
        this.socket = socket;
        socket.once('connect', () => resolve(this));
        socket.once('connect_error', reject);
        socket.on('room:state', state => { this.room = state; this.dispatchEvent(new CustomEvent('roomstate', { detail: state })); });
        socket.on('game:started', state => this.dispatchEvent(new CustomEvent('gamestarted', { detail: state })));
        socket.on('game:state', state => { this.latestState = state; this.dispatchEvent(new CustomEvent('gamestate', { detail: state })); });
        socket.on('app:error', error => this.dispatchEvent(new CustomEvent('error', { detail: error })));
        socket.on('room:created', data => { this.playerId = data.playerId; this.dispatchEvent(new CustomEvent('roomcreated', { detail: data })); });
        socket.on('room:joined', data => { this.playerId = data.playerId; this.dispatchEvent(new CustomEvent('roomjoined', { detail: data })); });
        socket.on('disconnect', reason => this.dispatchEvent(new CustomEvent('disconnected', { detail: { reason } })));
      });
    }
    createRoom(name) { this.#emit('room:create', { name }); }
    joinRoom(code, name) { this.#emit('room:join', { code, name }); }
    selectCat(catId) { this.#emit('player:claimCat', { catId }); }
    setReady(ready) { this.#emit('player:ready', { ready: Boolean(ready) }); }
    startGame() { this.#emit('room:start'); }
    sendInput(x, y) { this.#emit('player:input', { input: { x, y, attack: false, aimAngle: null } }); }
    leaveRoom() { this.#emit('room:leave'); this.room = null; this.latestState = null; }
    #emit(event, payload) { if (!this.socket?.connected) throw new Error('Brak połączenia z serwerem.'); this.socket.emit(event, payload); }
    getPlayers() { return this.latestState?.players || this.room?.players || []; }
  }
  window.WhiskerOnlineClient = WhiskerOnlineClient;
})();
