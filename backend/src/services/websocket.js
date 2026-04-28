const WebSocket = require('ws');
const url = require('url');
const jwt = require('jsonwebtoken');
const config = require('../config');

const clients = new Map();
const stationClients = new Map();
const userClients = new Map();

let wss = null;

const initWebSocket = (server) => {
  wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const token = url.parse(req.url, true).query.token;
    const stationId = url.parse(req.url, true).query.stationId;
    const userId = url.parse(req.url, true).query.userId;

    const clientId = generateClientId();
    clients.set(clientId, {
      ws,
      stationId: stationId ? parseInt(stationId) : null,
      userId: userId ? parseInt(userId) : null,
      token
    });

    if (stationId) {
      if (!stationClients.has(stationId)) {
        stationClients.set(stationId, new Set());
      }
      stationClients.get(stationId).add(clientId);
    }

    if (userId) {
      if (!userClients.has(userId)) {
        userClients.set(userId, new Set());
      }
      userClients.get(userId).add(clientId);
    }

    console.log(`WebSocket client connected: ${clientId}, station: ${stationId}, user: ${userId}`);

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        handleMessage(ws, data, clientId);
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    });

    ws.on('close', () => {
      handleDisconnect(clientId, stationId, userId);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      handleDisconnect(clientId, stationId, userId);
    });

    sendToClient(clientId, {
      type: 'connected',
      data: { clientId, message: 'WebSocket连接成功' }
    });
  });

  console.log('WebSocket server initialized');
};

const handleMessage = (ws, data, clientId) => {
  const { type, payload } = data;

  switch (type) {
    case 'ping':
      sendToClient(clientId, { type: 'pong', data: { timestamp: Date.now() } });
      break;

    case 'subscribe_station':
      if (payload?.stationId) {
        const client = clients.get(clientId);
        if (client) {
          client.stationId = parseInt(payload.stationId);
          if (!stationClients.has(payload.stationId)) {
            stationClients.set(payload.stationId, new Set());
          }
          stationClients.get(payload.stationId).add(clientId);
        }
      }
      break;

    case 'unsubscribe_station':
      if (payload?.stationId) {
        const client = clients.get(clientId);
        if (client) {
          client.stationId = null;
          if (stationClients.has(payload.stationId)) {
            stationClients.get(payload.stationId).delete(clientId);
          }
        }
      }
      break;

    default:
      console.log('Unknown WebSocket message type:', type);
  }
};

const handleDisconnect = (clientId, stationId, userId) => {
  clients.delete(clientId);

  if (stationId && stationClients.has(stationId)) {
    stationClients.get(stationId).delete(clientId);
  }

  if (userId && userClients.has(userId)) {
    userClients.get(userId).delete(clientId);
  }

  console.log(`WebSocket client disconnected: ${clientId}`);
};

const sendToClient = (clientId, message) => {
  const client = clients.get(clientId);
  if (client && client.ws.readyState === WebSocket.OPEN) {
    client.ws.send(JSON.stringify(message));
  }
};

const sendToStation = (stationId, message) => {
  if (stationClients.has(stationId)) {
    const clientIds = stationClients.get(stationId);
    clientIds.forEach(clientId => {
      sendToClient(clientId, message);
    });
  }
};

const sendToUser = (userId, message) => {
  if (userClients.has(userId)) {
    const clientIds = userClients.get(userId);
    clientIds.forEach(clientId => {
      sendToClient(clientId, message);
    });
  }
};

const broadcast = (message) => {
  clients.forEach((client, clientId) => {
    sendToClient(clientId, message);
  });
};

const generateClientId = () => {
  return 'ws_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

const getConnectedClients = () => {
  return {
    total: clients.size,
    stations: Array.from(stationClients.entries()).map(([stationId, clientIds]) => ({
      stationId,
      count: clientIds.size
    })),
    users: Array.from(userClients.entries()).map(([userId, clientIds]) => ({
      userId,
      count: clientIds.size
    }))
  };
};

module.exports = {
  initWebSocket,
  sendToClient,
  sendToStation,
  sendToUser,
  broadcast,
  getConnectedClients
};
