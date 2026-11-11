import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function generateReturnId() {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomBytes = crypto.randomBytes(3).toString('hex');
    return `RET-${dateStr}-${randomBytes}`;
}

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/services.html'));
});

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


router.get('/getOrderItems/:orderID', async (req, res) => {
    const { orderID } = req.params;

    try {
        // 1. Fetch orders sheet
        const orderRes = await fetch(
            `${process.env.SHEETDB_API_URL}?sheet=orders&ignore_cache=1`
        );

        if (!orderRes.ok) {
            throw new Error('Failed to fetch orders');
        }

        const orders = await orderRes.json();

        // 2. Find the specific order
        const orderRecord = orders.find(
            item => String(item.OrderID) === String(orderID)
        );

        if (!orderRecord) {
            return res.status(404).json({
                error: 'Order not found'
            });
        }

        // 3. Parse order items
        let orderItems = [];

        try {
            orderItems = JSON.parse(orderRecord.Items || '[]');
        } catch (error) {
            throw new Error('Invalid order items JSON format');
        }

        // 4. Fetch item_list sheet
        const itemRes = await fetch(
            `${process.env.SHEETDB_API_URL}?sheet=item_list&ignore_cache=1`
        );

        if (!itemRes.ok) {
            throw new Error('Failed to fetch item list');
        }

        const availableItems = await itemRes.json();

        // 5. Match ItemID and include ItemName
        const enrichedItems = orderItems.map(item => {
            const itemDetails = availableItems.find(
                product => String(product.ID) === String(item.itemID)
            );

            return {
                itemID: item.itemID,
                name: itemDetails
                    ? itemDetails.Name
                    : 'Unknown Item',
                quantity: item.quantity
            };
        });

        // 6. Return order items with item names
        res.json({
            orderID: orderRecord.OrderID,
            items: enrichedItems
        });

    } catch (error) {
        console.error('Error fetching order items:', error);

        res.status(500).json({
            error: 'Failed to fetch order items'
        });
    }
});


// 2. Get all catalog items (used for selection during exchange)
router.get('/getCatalogItems', async (req, res) => {
    try {
        const resList = await fetch(`${process.env.SHEETDB_API_URL}?sheet=item_list`);
        if (!resList.ok) throw new Error('Failed to fetch catalog');
        const items = await resList.json();
        res.json(items);
    } catch (error) {
        console.error('Error fetching catalog:', error);
        res.status(500).json({ error: 'Failed to fetch catalog items' });
    }
});

// 3. Submit a new return/exchange request
router.post('/submitReturn', async (req, res) => {
    const { orderID, category, returnedItems, replacementItems, returnReason } = req.body;

    try {
        // Generate a unique ReturnID
        const returnID = generateReturnId();

        const requestedAt = new Date().toLocaleString("sv-SE", {
            timeZone: "Asia/Kuala_Lumpur",
            hour12: false
        }).replace(",", "");

        const replacementItemsPayload = replacementItems.map(item => ({
            itemID: item.itemID,
            quantity: item.quantity
        }));

        const newReturnRecord = {
            ReturnID: returnID,
            OrderID: orderID,
            Category: category, // 'Refund' or 'Exchange'
            ReturnedItems: JSON.stringify(returnedItems || []),
            ReplacementItems: JSON.stringify(replacementItemsPayload || []),
            ReturnReason: returnReason || '',
            References: '--',
            RequestedAt: requestedAt,
            ReviewedAt: '--',
            Status: 'Pending',
            ApprovalRejectionReason: '--'
        };

        // Insert into SheetDB 'returns' sheet
        const sheetRes = await fetch(`${process.env.SHEETDB_API_URL}?sheet=returns`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ data: [newReturnRecord] })
        });

        if (!sheetRes.ok) {
            const errText = await sheetRes.text();
            throw new Error(`SheetDB Error: ${errText}`);
        }

        const jsonReturnRecord = {
            returnId: returnID,
            returnDate: requestedAt,
            orderId: orderID,
            category: category, // 'Refund' or 'Exchange'
            returnedItems: returnedItems || [],
            replacementItems: replacementItemsPayload || [],
            returnReason: returnReason || '',
            status: 'Pending',
        };

        const dirPath = path.join(__dirname, '../../../uipath/Stocker/Input/Returns');

        // Ensure the directory exists
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }

        const filePath = path.join(dirPath, `${returnID}.json`);
        const tempPath = path.join(dirPath, `${returnID}.tmp`);

        // Write the order data to a temporary file first, then rename it to the final file name
        // This ensures that the file is fully written before it is renamed, preventing any issues with partially written files.
        fs.writeFileSync(tempPath, JSON.stringify(jsonReturnRecord, null, 2));
        fs.renameSync(tempPath, filePath);

        res.json({ success: true, message: 'Return request submitted successfully', returnID });
    } catch (error) {
        console.error('Error submitting return request:', error);
        res.status(500).json({ error: 'Failed to submit return request' });
    }
});

export default router;