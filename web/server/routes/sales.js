import express from 'express';
import path from 'path';
import client from '../services/sheetdb.js';
import { fileURLToPath } from 'url';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/sales.html'));
});

// GET all inventory items
router.get('/getInventory', async (req, res) => {
    try {
        // Fetch data from both sheets in parallel
        const [items, quantity] = await Promise.all([
            client.read({ sheet: "item_list" }),
            client.read({ sheet: "inventory_table" })
        ]);

        // Join the data based on ItemID
        const joinedData = JSON.parse(items).map(function (item) {
            const itemQty = JSON.parse(quantity).find(function (inv) {
                return inv.ItemID === item.ID;
            }) || {};

            return {
                item_id: item.ID,
                item_name: item.Name,
                item_quantity: itemQty.Quantity || 0
            };
        });

        res.json(joinedData);
    } catch (error) {
        console.error('Error fetching inventory data:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;