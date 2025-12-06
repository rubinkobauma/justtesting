// server.js (Node.js - Requires 'ws' package)

const WebSocket = require('ws');
// Use the port provided by the hosting environment (like Render/Cyclic)
const PORT = process.env.PORT || 8080; 

// 1. Create the WebSocket Server
const wss = new WebSocket.Server({ port: PORT });
console.log(`WebSocket Audio Relay Server started on port ${PORT}`);

// Array to store all connected Parent Dashboard clients
const parentClients = [];
let androidClient = null; // Track the single Android streaming device

wss.on('connection', (ws, req) => {
    // Check the URL path to identify the client
    const urlPath = req.url || '/';
    
    // --- Android Connection (The Sender) ---
    if (urlPath === '/android_stream') {
        if (androidClient) {
            // Already streaming: close the new connection (or implement stream switching logic)
            ws.close(1000, 'Another device is already streaming.');
            return;
        }
        androidClient = ws;
        console.log('--- Android device connected to stream ---');

        ws.on('message', (audioChunk) => {
            // Audio chunk received from Android. Relay it instantly to all Parent Dashboards.
            parentClients.forEach(parent => {
                if (parent.readyState === WebSocket.OPEN) {
                    parent.send(audioChunk); 
                }
            });
        });

        ws.on('close', () => {
            console.log('--- Android device disconnected ---');
            androidClient = null;
        });
        
    // --- Parent Dashboard Connection (The Receiver) ---
    } else if (urlPath === '/parent_listen') {
        parentClients.push(ws);
        console.log('Parent dashboard connected for listening.');

        ws.on('close', () => {
            // Remove the disconnected parent from the list
            const index = parentClients.indexOf(ws);
            if (index > -1) {
                parentClients.splice(index, 1);
            }
            console.log('Parent dashboard disconnected.');
        });
    }
});