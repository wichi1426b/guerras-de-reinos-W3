/* Guerra de Reinos — cliente de red propio. Ofrece la misma interfaz que la capacidad `room` de Claude
   (onPeers, on, emit, peers, presence, join, leave) pero sobre un WebSocket al servidor de server.js.
   Así game.js funciona igual dentro de Claude y en una URL normal. */
(function () {
  window.GDR_ROOM = function () {
    return new Promise(function (resolve, reject) {
      if (!/^https?:$/.test(location.protocol)) return reject(new Error('Abre el juego desde la dirección del servidor (no desde un archivo).'));
      var ws, myId = null, rooms = {}, done = false, retry = 0, scb = [], key = '';
      try { key = sessionStorage.getItem('gdr-key') || ''; if (!key) { var ab = new Uint8Array(12); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(ab); else for (var q = 0; q < 12; q++) ab[q] = Math.random() * 256; key = Array.prototype.map.call(ab, function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); sessionStorage.setItem('gdr-key', key); } } catch (e) { key = ''; }
      function state(up) { scb.forEach(function (cb) { try { cb(up); } catch (e) { } }); }
      function open() {
        ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws' + (key ? '?k=' + key : ''));
        ws.onopen = function () { retry = 0; };
        ws.onerror = function () { if (!done) { done = true; reject(new Error('sin servidor')); } };
        ws.onclose = function () { if (!done) { done = true; reject(new Error('sin servidor')); } else { state(false); setTimeout(open, Math.min(5000, 800 + retry++ * 700)); } };
        ws.onmessage = function (ev) {
          var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (m.t === 'hello') {
            myId = m.id; state(true);
            if (!done) { done = true; resolve(make('main')); }
            Object.keys(rooms).forEach(function (n) { raw({ t: 'join', room: n }); if (rooms[n].pres) raw({ t: 'pres', room: n, p: rooms[n].pres }); });
            return;
          }
          var r = rooms[m.room]; if (!r) return;
          if (m.t === 'peers') {
            var list = m.peers.map(function (p) { return { peer: p.peer, isMe: p.peer === myId, sameTab: p.peer === myId, presence: p.presence }; });
            r.list = list;
            var ch = { peers: list, left: m.left || [], joined: [] };
            r.pcb.forEach(function (cb) { try { cb(ch); } catch (e) { console.error(e); } });
          } else if (m.t === 'msg') (r.cb[m.topic] || []).forEach(function (cb) { try { cb({ data: m.data, peer: m.peer }); } catch (e) { console.error(e); } });
        };
      }
      function raw(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
      function make(name) {
        var r = rooms[name] || (rooms[name] = { cb: {}, pcb: [], list: [], pres: {} });
        raw({ t: 'join', room: name });
        var api = {
          onPeers: function (cb) { r.pcb.push(cb); },
          onState: function (cb) { scb.push(cb); },
          on: function (topic, cb) { (r.cb[topic] = r.cb[topic] || []).push(cb); },
          emit: function (topic, data) { raw({ t: 'emit', room: name, topic: topic, data: data }); return Promise.resolve(); },
          peers: function () { return r.list.slice(); },
          presence: function (p) { Object.keys(p).forEach(function (k) { if (p[k] === null) delete r.pres[k]; else r.pres[k] = p[k]; }); raw({ t: 'pres', room: name, p: p }); return Promise.resolve(); },
          join: function (n) { return Promise.resolve(make(n)); },
          leave: function () { raw({ t: 'leave', room: name }); delete rooms[name]; return Promise.resolve(); }
        };
        return api;
      }
      open();
    });
  };
})();
