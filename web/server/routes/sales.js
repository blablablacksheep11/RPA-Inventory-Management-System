import express from 'express';
import path from 'path';
import client from '../services/sheetdb.js';
import { fileURLToPath } from 'url';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// GET all inventory items (e.g., /api/inventory)
router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/sales.html'));
});

router.get('/getInventory', (req, res) => {
    client.read({ sheet: "item_list" }).then(function (data) {
        console.log(data);
        res.json(data);
    }, function (err) {
        console.log(err);
    });
});

export default router;