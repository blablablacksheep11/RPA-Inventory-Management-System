import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { socketSetup } from './services/socket.js';
import salesRoutes from './routes/sales.js';
import returnsRoutes from './routes/returns.js';
import servicesRoutes from './routes/services.js';

// Create an Express application
const app = express();
const port = process.env.PORT || 3000;

// Create an HTTP server and attach Socket.IO
const httpServer = createServer(app);
socketSetup(httpServer); // Setup socket connection

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from the 'client' directory
app.use(express.static(path.join(__dirname, '../client')));

// API routes
app.use(express.json());
app.use('/sales', salesRoutes);
app.use('/returns', returnsRoutes);
app.use('/services', servicesRoutes);

// Serve the home page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/sales.html'));
});

httpServer.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});