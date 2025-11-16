const WebSocket = require('ws');

const token = process.argv[2];
const wsUrl = token ? `ws://localhost:3000/ws?token=${token}` : 'ws://localhost:3000/ws';

console.log(`Connecting to ${wsUrl}...`);

const ws = new WebSocket(wsUrl);

ws.on('open', () => {
  console.log('Connected to API Gateway WebSocket');

  setTimeout(() => {
    ws.send(JSON.stringify({ type: 'ping' }));
  }, 1000);

  setTimeout(() => {
    ws.send(JSON.stringify({ type: 'subscribe', channel: 'notifications' }));
  }, 2000);

  setTimeout(() => {
    ws.send(
      JSON.stringify({
        type: 'broadcast',
        message: 'Hello from WebSocket client!',
      })
    );
  }, 3000);
});

ws.on('message', data => {
  const message = JSON.parse(data.toString());
  console.log('Received:', JSON.stringify(message, null, 2));
});

ws.on('error', error => {
  console.error('WebSocket error:', error.message);
});

ws.on('close', (code, reason) => {
  console.log(`Connection closed: ${code} - ${reason.toString()}`);
  process.exit(0);
});

setTimeout(() => {
  console.log('Closing connection...');
  ws.close();
}, 10000);
