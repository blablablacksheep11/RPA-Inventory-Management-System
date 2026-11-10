let inventoryCatalog = [];
let selectedReplacements = [];

// Fetch catalog items on load for exchange option
window.onload = async function () {
    try {
        const res = await fetch('/services/getInventory'); // or your inventory endpoint
        if (res.ok) {
            inventoryCatalog = await res.json();
            const select = document.getElementById('inventory-select');
            inventoryCatalog.forEach(inv => {
                const opt = document.createElement('option');
                opt.value = inv.item_id;
                opt.textContent = `${inv.item_name} (Stock: ${inv.item_quantity || 0})`;
                select.appendChild(opt);
            });
        }
    } catch (e) {
        console.warn("Could not preload inventory catalog automatically:", e);
    }
};

async function lookupOrder() {
    const orderId = document.getElementById('order-id-input').value.trim();
    const notification = document.getElementById('notification-box');

    if (!orderId) {
        showNotification("Please enter a valid Order ID.", "error");
        return;
    }

    showNotification("Searching for order...", "info");

    try {
        const response = await fetch(`/services/getOrderItems/${orderId}`);
        if (!response.ok) {
            throw new Error("Order not found or unable to fetch order details.");
        }

        const order = await response.json();

        // Populate Order Items Checkboxes
        const container = document.getElementById('order-items-container');
        container.innerHTML = "";

        let itemsList = [];
        try {
            itemsList = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []);
        } catch (err) {
            itemsList = [];
        }

        if (itemsList.length === 0) {
            container.innerHTML = `<div class="text-sm text-gray-500 italic">No items found under this order.</div>`;
        } else {
            itemsList.forEach((item, index) => {
                const label = document.createElement('label');
                label.className = "flex items-center justify-between p-3 border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors";

                const leftDiv = document.createElement('div');
                leftDiv.className = "flex items-center gap-3";

                const checkbox = document.createElement('input');
                checkbox.type = "checkbox";
                checkbox.name = "returnItemCheckbox";
                checkbox.value = item.itemID || item.id;
                checkbox.dataset.name = item.name || item.ItemName || "Product";
                checkbox.className = "w-4 h-4 text-teal-600 rounded focus:ring-teal-500";

                const nameSpan = document.createElement('span');
                nameSpan.className = "text-sm font-medium text-gray-800";
                nameSpan.textContent = `${item.name || item.ItemName || item.itemID} (ID: ${item.itemID || item.id})`;

                leftDiv.appendChild(checkbox);
                leftDiv.appendChild(nameSpan);

                const qtyInput = document.createElement('input');
                qtyInput.type = "number";
                qtyInput.min = "1";
                qtyInput.max = item.quantity || 5;
                qtyInput.value = "1";
                qtyInput.className = "w-20 px-2 py-1 border border-gray-300 rounded-lg text-sm text-center";
                qtyInput.id = `qty-${item.itemID || item.id}`;

                label.appendChild(leftDiv);
                label.appendChild(qtyInput);
                container.appendChild(label);
            });
        }

        document.getElementById('return-form-content').classList.remove('hidden');
        showNotification("Order successfully loaded. Select items to proceed.", "success");

    } catch (error) {
        console.error(error);
        showNotification(error.message || "Failed to lookup order.", "error");
        document.getElementById('return-form-content').classList.add('hidden');
    }
}

function toggleCategory(category) {
    const exchangeSection = document.getElementById('exchange-section');
    if (category === 'Exchange') {
        exchangeSection.classList.remove('hidden');
    } else {
        exchangeSection.classList.add('hidden');
        selectedReplacements = [];
        renderReplacementsList();
    }
}

function addReplacementItem() {
    const select = document.getElementById('inventory-select');
    const qtyInput = document.getElementById('replacement-qty');
    const itemId = select.value;
    const itemName = select.options[select.selectedIndex]?.text || itemId;
    const qty = parseInt(qtyInput.value, 10) || 1;

    if (!itemId) {
        alert("Please select an item from the inventory catalog.");
        return;
    }

    // Check if already added
    const existing = selectedReplacements.find(i => i.itemID === itemId);
    if (existing) {
        existing.quantity += qty;
    } else {
        selectedReplacements.push({ itemID: itemId, itemName: itemName, quantity: qty });
    }

    renderReplacementsList();
    select.value = "";
    qtyInput.value = "1";
}

function renderReplacementsList() {
    const container = document.getElementById('replacement-items-list');
    if (selectedReplacements.length === 0) {
        container.innerHTML = `<div class="text-xs text-gray-500 italic">No replacement items added yet.</div>`;
        return;
    }

    container.innerHTML = "";
    selectedReplacements.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = "flex items-center justify-between bg-white p-2.5 rounded-lg border border-gray-200 text-sm";
        row.textContent = `${item.itemName} (x${item.quantity})`;

        const removeBtn = document.createElement('button');
        removeBtn.type = "button";
        removeBtn.className = "text-red-500 hover:text-red-700 text-xs font-semibold px-2 py-1";
        removeBtn.textContent = "Remove";
        removeBtn.onclick = function () {
            selectedReplacements.splice(index, 1);
            renderReplacementsList();
        };

        row.appendChild(removeBtn);
        container.appendChild(row);
    });
}

async function submitReturnRequest() {
    const orderId = document.getElementById('order-id-input').value.trim();
    const category = document.querySelector('input[name="category"]:checked').value;
    const reason = document.getElementById('return-reason').value.trim();

    // Collect checked items
    const checkboxes = document.querySelectorAll('input[name="returnItemCheckbox"]:checked');
    const returnedItems = [];

    checkboxes.forEach(cb => {
        const itemId = cb.value;
        const qtyInput = document.getElementById(`qty-${itemId}`);
        const qty = qtyInput ? parseInt(qtyInput.value, 10) || 1 : 1;
        returnedItems.push({ itemID: itemId, quantity: qty });
    });

    if (returnedItems.length === 0) {
        showNotification("Please select at least one item to return.", "error");
        return;
    }

    if (category === 'Exchange' && selectedReplacements.length === 0) {
        showNotification("Please select at least one replacement item for an exchange.", "error");
        return;
    }

    if (!reason) {
        showNotification("Please provide a reason for the return.", "error");
        return;
    }

    const payload = {
        orderID: orderId,
        category: category,
        returnedItems: returnedItems,
        replacementItems: category === 'Exchange' ? selectedReplacements : [],
        returnReason: reason
    };

    showNotification("Submitting return request...", "info");

    try {
        const response = await fetch('/services/submitReturn', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error("Failed to submit return request.");
        }

        const result = await response.json();
        showNotification("Return request submitted successfully! Awaiting review.", "success");

        // Reset Form
        setTimeout(() => {
            location.reload();
        }, 2000);

    } catch (error) {
        console.error(error);
        showNotification(error.message || "Server error while submitting request.", "error");
    }
}

function showNotification(message, type) {
    const box = document.getElementById('notification-box');
    box.textContent = message;
    box.classList.remove('hidden', 'bg-red-100', 'text-red-700', 'bg-green-100', 'text-green-700', 'bg-blue-100', 'text-blue-700');

    if (type === 'error') {
        box.classList.add('bg-red-100', 'text-red-700');
    } else if (type === 'success') {
        box.classList.add('bg-green-100', 'text-green-700');
    } else {
        box.classList.add('bg-blue-100', 'text-blue-700');
    }
}