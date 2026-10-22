import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import salesRoutes from './routes/sales.js';

// Create an Express application
const app = express();
const port = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from the 'client' directory
app.use(express.static(path.join(__dirname, '../client')));

// API routes
app.use(express.json());
app.use('/sales', salesRoutes);

// Serve the home page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/home.html'));
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});