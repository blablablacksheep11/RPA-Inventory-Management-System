// Establish a WebSocket connection to the server.
const socket = io('http://localhost:3000');
socket.on('connect', () => {
    console.log(`Connected to server with ID: ${socket.id}`);
});

const cartItems = [];
let inventoryItems = [];

// Fetch inventory data from the server and populate the inventory table.
function fetchInventory() {
    fetch("/sales/getInventory")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Failed to fetch inventory");
            }

            return response.json();
        })
        .then(function (items) {
            inventoryItems = items;

            const totalItemQty = items.length;

            const availableToOrder = items.filter(function (item) {
                return Number(item.item_quantity) > 0;
            }).length;

            const runningLow = items.filter(function (item) {
                return Number(item.item_quantity) <= 5;
            }).length;

            // Update inventory summary counts.
            document.getElementById("total-item-qty").textContent = totalItemQty;
            document.getElementById("available-to-order").textContent = availableToOrder;
            document.getElementById("running-low").textContent = runningLow;

            const tableBody = document.getElementById("items-table-body");
            tableBody.innerHTML = "";

            items.forEach(function (item) {
                // Create a new row for each item.
                const row = document.createElement("tr");

                const nameCell = document.createElement("td");
                nameCell.className = "px-5 py-3";

                const itemName = document.createElement("p");
                itemName.className = "text-gray-500 text-sm";
                itemName.textContent = item.item_name;

                const itemId = document.createElement("p");
                itemId.className = "text-gray-400 text-xs";
                itemId.textContent = item.item_id + " · " + formatPrice(Number(item.item_price));

                nameCell.appendChild(itemName);
                nameCell.appendChild(itemId);

                const qtyCell = document.createElement("td");
                qtyCell.className = "text-gray-500 text-sm px-5 py-3";
                qtyCell.textContent = item.item_quantity;

                const statusCell = document.createElement("td");
                statusCell.className = "text-gray-500 text-sm px-5 py-3";
                statusCell.textContent = Number(item.item_quantity) > 0 ? "In Stock" : "Out of Stock";

                const actionCell = document.createElement("td");
                actionCell.className = "px-5 py-3";

                const orderBtn = document.createElement("button");
                orderBtn.type = "button";
                orderBtn.textContent = "+";
                orderBtn.className = "w-8 h-8 border border-gray-300 text-gray-500 rounded-md hover:bg-gray-100";

                orderBtn.disabled = Number(item.item_quantity) <= 0;

                if (orderBtn.disabled) {
                    orderBtn.classList.add("opacity-40", "cursor-not-allowed");
                }

                orderBtn.addEventListener("click", function () {
                    addToCart(item);
                });

                actionCell.appendChild(orderBtn);

                row.appendChild(nameCell);
                row.appendChild(qtyCell);
                row.appendChild(statusCell);
                row.appendChild(actionCell);

                tableBody.appendChild(row);
            });

            // Update the cart display after fetching inventory.
            updateCart();
        })
        .catch(function (error) {
            console.error("Error fetching inventory:", error);
        });
}

// Format a number as Malaysian Ringgit.
function formatPrice(amount) {
    return "RM" + amount.toFixed(2);
}

// Find an item's available stock in the inventory.
function getAvailableStock(itemId) {
    const item = inventoryItems.find(function (inventoryItem) {
        return String(inventoryItem.item_id) === String(itemId);
    });

    return item ? Number(item.item_quantity) : 0;
}

// Add an item to the cart.
// If the item already exists, increase its quantity.
function addToCart(item) {
    const existingItem = cartItems.find(function (cartItem) {
        return String(cartItem.item_id) === String(item.item_id);
    });

    const availableStock = getAvailableStock(item.item_id);

    const currentQuantity = existingItem
        ? existingItem.quantity
        : 0;

    // Prevent ordering more than the available stock.
    if (currentQuantity >= availableStock) {
        alert("Cannot add more. Available stock: " + availableStock);
        return;
    }

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cartItems.push({
            item_id: item.item_id,
            item_name: item.item_name,
            item_price: Number(item.item_price),
            stock: availableStock,
            quantity: 1
        });
    }

    updateCart();
}

// Reduce the quantity of an item by one.
function reduceQuantity(itemId) {
    const index = cartItems.findIndex(function (item) {
        return String(item.item_id) === String(itemId);
    });

    if (index === -1) {
        return;
    }

    cartItems[index].quantity -= 1;

    // Remove the item completely when quantity reaches zero.
    if (cartItems[index].quantity <= 0) {
        cartItems.splice(index, 1);
    }

    updateCart();
}

// Remove an item regardless of its current quantity.
function removeFromCart(itemId) {
    const index = cartItems.findIndex(function (item) {
        return String(item.item_id) === String(itemId);
    });

    if (index !== -1) {
        cartItems.splice(index, 1);
    }

    updateCart();
}

// Render the cart and update all totals.
function updateCart() {
    const cart = document.getElementById("cart");

    cart.innerHTML = "";

    let totalUnits = 0;
    let totalPrice = 0;

    // Empty cart
    if (cartItems.length === 0) {
        const emptyMessage = document.createElement("p");

        emptyMessage.className = "text-gray-500 text-sm font-sans";
        emptyMessage.textContent = "No items in your order";

        cart.appendChild(emptyMessage);
    }
    // Cart with items
    else {
        cart.className = "border-b-2 border-gray-300 flex flex-col justify-center px-4 py-3";

        cartItems.forEach(function (item) {
            totalUnits += item.quantity;
            totalPrice += item.item_price * item.quantity;

            const itemContainer = document.createElement("div");
            itemContainer.className = "w-full flex justify-between py-3 border-b border-gray-200";

            // Item name and total item price.
            const details = document.createElement("div");
            details.className = "flex flex-col justify-center items-start gap-2";

            // Item name
            const name = document.createElement("p");
            name.className = "text-gray-700 text-sm font-semibold";
            name.textContent = item.item_name;

            const price = document.createElement("p");
            price.className = "text-gray-500 text-sm whitespace-nowrap";
            price.textContent = formatPrice(item.item_price * item.quantity);

            details.appendChild(name);
            details.appendChild(price);

            // Quantity controls.
            const controls = document.createElement("div");
            controls.className = "flex justify-between items-center";

            const buttons = document.createElement("div");
            buttons.className = "flex items-center gap-2";

            const minusButton = document.createElement("button");
            minusButton.type = "button";
            minusButton.textContent = "-";
            minusButton.className = "w-7 h-7 border rounded hover:bg-gray-100";
            minusButton.setAttribute("aria-label", "Reduce quantity");

            minusButton.addEventListener("click", function () {
                reduceQuantity(item.item_id);
            });

            const quantity = document.createElement("span");
            quantity.className = "text-sm font-semibold min-w-5 text-center";
            quantity.textContent = item.quantity;

            const plusButton = document.createElement("button");
            plusButton.type = "button";
            plusButton.textContent = "+";
            plusButton.className = "w-7 h-7 border rounded hover:bg-gray-100";
            plusButton.setAttribute("aria-label", "Increase quantity");

            // Disable the plus button when stock is exhausted.
            plusButton.disabled = item.quantity >= getAvailableStock(item.item_id);

            if (plusButton.disabled) {
                plusButton.classList.add("opacity-40", "cursor-not-allowed");
            }

            plusButton.addEventListener("click", function () {
                addToCart(item);
            });

            buttons.appendChild(minusButton);
            buttons.appendChild(quantity);
            buttons.appendChild(plusButton);

            controls.appendChild(buttons);

            itemContainer.appendChild(details);
            itemContainer.appendChild(controls);

            cart.appendChild(itemContainer);
        });
    }

    // Update the cart summary.
    document.getElementById("cart-item-count").textContent = cartItems.length;
    document.getElementById("cart-total-units").textContent = totalUnits + (totalUnits === 1 ? " unit" : " units");
    document.getElementById("cart-total-price").textContent = formatPrice(totalPrice);
    document.getElementById("cart-estimated-total").textContent = formatPrice(totalPrice);
    document.getElementById("place-order-btn").disabled = cartItems.length === 0;
}

function placeOrder() {
    if (cartItems.length === 0) {
        alert("Your cart is empty. Please add items before placing an order.");
        return;
    }

    // Send the cart data to the server for processing.
    fetch("/sales/placeOrder", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ items: cartItems })
    })
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Failed to place order");
            }
            return response.json();
        })
        .then(function (data) {
            alert("Order placed successfully!");
            // Clear the cart after successful order placement.
            cartItems.length = 0;
            updateCart();
        })
        .catch(function (error) {
            console.error("Error placing order:", error);
            alert("There was an error placing your order. Please try again.");
        });
}

// Load navbar and fetch inventory data when the page is fully loaded.
document.addEventListener("DOMContentLoaded", function () {
    fetch('./components/navbar.html')
        .then(response => response.text())
        .then(data => {
            document.getElementById('navbar-placeholder').innerHTML = data;
        });
    fetchInventory();
});

socket.on('updateStock', function () {
    // Fetch the latest inventory data when the stock is updated.
    fetchInventory();
});