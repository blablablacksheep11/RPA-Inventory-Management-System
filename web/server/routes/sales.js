import express from 'express';
import fs from 'fs';
import path from 'path';
import client from '../services/sheetdb.js';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function generateOrderId() {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomBytes = crypto.randomBytes(3).toString('hex');
    return `ORD-${dateStr}-${randomBytes}`;
}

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
                item_id: item['ID'],
                item_name: item['Name'],
                item_quantity: itemQty['Quantity'] || 0,
                item_price: item['Unit Price'] || 0
            };
        });

        res.json(joinedData);
    } catch (error) {
        console.error('Error fetching inventory data:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// POST to place an order
router.post('/placeOrder', async (req, res) => {
    const { items } = req.body;

    const orderId = generateOrderId();
    const orderDate = new Date().toISOString();

    const orderItems = items.map(item => ({
        itemID: item.item_id,
        quantity: item.quantity,
    }));

    const orderData = {
        orderId: orderId || `ORD-${Date.now()}`,
        orderDate: orderDate,
        items: orderItems,
        status: 'Pending'
    };

    try {
        // Insert order into the orders sheet
        await client.create(
            {
                OrderID: orderId,
                OrderDate: orderDate,
                Items: JSON.stringify(orderItems),
                Status: 'Pending'
            },
            "orders"
        );

        const dirPath = path.join(__dirname, '../../../uipath/orders');
        console.log(dirPath);
        // Ensure the directory exists
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }

        const filePath = path.join(dirPath, `${orderId}.json`);
        const tempPath = path.join(dirPath, `${orderId}.tmp`);

        // Write the order data to a temporary file first, then rename it to the final file name
        // This ensures that the file is fully written before it is renamed, preventing any issues with partially written files.
        fs.writeFileSync(tempPath, JSON.stringify(orderData, null, 2));
        fs.renameSync(tempPath, filePath);
    } catch (error) {
        console.error('Error placing order:', error);
        return res.status(500).json({ error: 'Failed to place order' });
    }

    res.json({ message: 'Order placed successfully', orderId });
})

export default router;