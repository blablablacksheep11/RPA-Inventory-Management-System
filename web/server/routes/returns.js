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

function generateReturnId() {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomBytes = crypto.randomBytes(3).toString('hex');
    return `RET-${dateStr}-${randomBytes}`;
}

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/returns.html'));
});

// GET all returns requests
router.get('/getReturn', async (req, res) => {
    try {
        const [returns, inventoryItems] = await Promise.all([
            fetch(`${process.env.SHEETDB_API_URL}?sheet=returns&sort_by=RequestedAt&ignore_cache=1`).then((response) => response.json()),
            fetch(`${process.env.SHEETDB_API_URL}?sheet=item_list&ignore_cache=1`).then((response) => response.json())
        ]);

        const reviewRequiredReturns = returns.filter(item =>
            item.Status && item.Status.toLowerCase() === 'review_required'
        );

        const joinedData = reviewRequiredReturns.map(function (returnRecord) {
            // Helper function to parse a JSON string and enrich it with inventory data
            const parseAndEnrich = (jsonString) => {
                let list = [];
                try {
                    list = JSON.parse(jsonString || '[]');
                } catch (e) {
                    list = [];
                }

                return list.map(function (retItem) {
                    const matchedInv = inventoryItems.find(function (inv) {
                        return inv.ID === retItem.itemID || inv.ItemID === retItem.itemID;
                    }) || {};

                    return {
                        item_id: retItem.itemID,
                        item_name: matchedInv.Name || 'Unknown Item',
                        item_quantity: retItem.quantity || 0,
                        item_price: matchedInv['Unit Price'] || 0
                    };
                });
            };

            return {
                ...returnRecord,
                ReturnedItems: parseAndEnrich(returnRecord.ReturnedItems),
                ReplacementItems: parseAndEnrich(returnRecord.ReplacementItems)
            };
        });

        res.json(joinedData);
    } catch (error) {
        console.error('Error fetching returns data:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// POST to update the status of a return request and adjust inventory stock
router.post('/updateReturnStatus', async (req, res) => {
    const { returnID, status, reason } = req.body;

    try {
        // 1. Fetch all return records
        const returnRes = await fetch(
            `${process.env.SHEETDB_API_URL}?sheet=returns`
        );

        if (!returnRes.ok) {
            throw new Error('Failed to fetch return records');
        }

        const returnData = await returnRes.json();

        // Find the specific return record
        const record = returnData.find(
            item => String(item.ReturnID) === String(returnID)
        );

        if (!record) {
            return res.status(404).json({
                error: 'Return record not found'
            });
        }

        // 2. Prevent duplicate approval
        if (record.Status === 'Approved') {
            return res.status(400).json({
                error: 'This return has already been approved'
            });
        }

        // Validate requested status
        if (!['Approved', 'Rejected'].includes(status)) {
            return res.status(400).json({
                error: 'Invalid return status'
            });
        }

        const category = (record.Category || '').toLowerCase();

        // 3. Parse returned and replacement items
        const parseItems = (val) => {
            if (!val) return [];

            if (typeof val === 'object') {
                return val;
            }

            try {
                return JSON.parse(val);
            } catch (error) {
                return [];
            }
        };

        const returnedItems = parseItems(record.ReturnedItems);
        const replacementItems = parseItems(record.ReplacementItems);

        // 4. Fetch all inventory records
        const invRes = await fetch(
            `${process.env.SHEETDB_API_URL}?sheet=inventory_table`
        );

        if (!invRes.ok) {
            throw new Error('Failed to fetch inventory records');
        }

        const inventory = await invRes.json();

        // 5. Adjust inventory if the return is approved
        if (status === 'Approved') {

            const adjustStock = async (itemID, quantityChange) => {

                const invItem = inventory.find(
                    item =>
                        String(item.ID || item.ItemID) === String(itemID)
                );

                if (!invItem) {
                    throw new Error(
                        `Inventory item not found: ${itemID}`
                    );
                }

                const currentQty = parseInt(
                    invItem.Quantity || invItem.item_quantity || 0,
                    10
                );

                const newQty = currentQty + Number(quantityChange);

                if (!Number.isFinite(newQty) || newQty < 0) {
                    throw new Error(
                        `Invalid stock quantity for item ${itemID}`
                    );
                }

                const lookupId = invItem.ID || invItem.ItemID;

                const updateRes = await fetch(
                    `${process.env.SHEETDB_API_URL}/ItemID/${lookupId}?sheet=inventory_table`,
                    {
                        method: 'PATCH',
                        headers: {
                            'Accept': 'application/json',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            Quantity: newQty,
                            LastUpdatedAt: new Date().toLocaleString('sv-SE', {
                                timeZone: 'Asia/Kuala_Lumpur',
                                hour12: false
                            })
                        })
                    }
                );

                if (!updateRes.ok) {
                    throw new Error(
                        `Failed to update stock for item ${itemID}`
                    );
                }

                // Update local inventory to reflect the latest quantity
                invItem.Quantity = newQty;
            };

            // Refund: Add returned items back to stock
            if (category === 'refund') {

                for (const item of returnedItems) {
                    await adjustStock(
                        item.itemID,
                        item.quantity
                    );
                }

            }

            // Exchange: Add returned items and deduct replacement items
            else if (category === 'exchange') {

                for (const item of returnedItems) {
                    await adjustStock(
                        item.itemID,
                        item.quantity
                    );
                }

                for (const item of replacementItems) {
                    await adjustStock(
                        item.itemID,
                        -item.quantity
                    );
                }

            }
        }

        // 6. Update return status
        const reviewedAt = new Date().toLocaleString('sv-SE', {
            timeZone: 'Asia/Kuala_Lumpur',
            hour12: false
        });

        const statusRes = await fetch(
            `${process.env.SHEETDB_API_URL}/ReturnID/${returnID}?sheet=returns`,
            {
                method: 'PATCH',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    Status: status,
                    ApprovalRejectionReason: reason || '',
                    ReviewedAt: reviewedAt
                })
            }
        );

        if (!statusRes.ok) {
            throw new Error('Failed to update return status');
        }

        // 7. Return success response
        res.json({
            message: 'Return status updated and inventory adjusted successfully',
            returnID,
            status,
            reviewedAt
        });

    } catch (error) {

        console.error(
            'Error updating return status and inventory:',
            error
        );

        res.status(500).json({
            error: 'Failed to update return status and adjust inventory',
            details: error.message
        });
    }
});


export default router;