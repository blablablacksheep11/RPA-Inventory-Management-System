import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { socket } from '../services/socket.js';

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
            fetch(`${process.env.SHEETDB_API_URL}?sheet=item_list&ignore_cache=1`).then((response) => response.json()),
            fetch(`${process.env.SHEETDB_API_URL}?sheet=inventory_table&ignore_cache=1`).then((response) => response.json())
        ]);

        // Join the data based on ItemID
        const joinedData = items.map(function (item) {
            const itemQty = quantity.find(function (inv) {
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
    const orderDate = new Date().toLocaleString("sv-SE", {
        timeZone: "Asia/Kuala_Lumpur",
        hour12: false
    }).replace(",", "");;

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
        await fetch(`${process.env.SHEETDB_API_URL}?sheet=orders`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                data: {
                    OrderID: orderId,
                    OrderDate: orderDate,
                    Items: JSON.stringify(orderItems),
                    Status: 'Pending',
                    ProcessedAt: '--'
                }
            })
        })

        const dirPath = path.join(__dirname, '../../../uipath/Stocker/Input/Orders');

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

// POST to update stock level after order processing (uipath will call this endpoint)
router.post('/updateStock', async (req, res) => {
    try {
        socket.emit('updateStock'); // Emit the updateStock event to the client side
    } catch (error) {
        console.error('Error emitting updateStock event:', error);
        return res.status(500).json({ error: 'Failed to emit updateStock event' });
    }

    res.json({ message: 'Stock updated successfully' });
});

export default router;