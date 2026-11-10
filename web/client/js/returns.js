function fetchReturns() {
    fetch("/returns/getReturn")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Failed to fetch returns");
            }
            return response.json();
        })
        .then(function (items) {
            const containerDiv = document.getElementById("returns-container");
            containerDiv.innerHTML = "";

            items.forEach(function (item) {
                // Since item.ReturnedItems is already an array of objects
                const parsedItems = Array.isArray(item.ReturnedItems) ? item.ReturnedItems : [];

                // Calculate total quantity using your new property names (item_quantity)
                const totalQuantity = parsedItems.reduce((sum, i) => sum + (i.item_quantity || 0), 0);

                // Main card wrapper div
                const cardDiv = document.createElement("div");
                cardDiv.className = "bg-white border border-gray-200 rounded-lg shadow-sm p-4 mb-4 hover:shadow-md transition-shadow";

                const contentWrapper = document.createElement("div");
                contentWrapper.className = "space-y-3";

                // Top row: Order ID and Requested Date
                const topDiv = document.createElement("div");
                topDiv.className = "flex justify-between items-center text-sm text-gray-500 border-b pb-2";

                const orderIdContainer = document.createElement("div");
                orderIdContainer.className = "flex items-center gap-2";

                const orderIdLabel = document.createElement("span");
                orderIdLabel.className = "font-semibold text-gray-700";
                orderIdLabel.textContent = "Order ID:";

                const orderIdValue = document.createElement("span");
                orderIdValue.className = "text-gray-900 font-mono";
                orderIdValue.textContent = item.OrderID || "--";

                orderIdContainer.appendChild(orderIdLabel);
                orderIdContainer.appendChild(orderIdValue);

                const dateDiv = document.createElement("div");
                dateDiv.textContent = `Requested: ${item.RequestedAt || "--"}`;

                topDiv.appendChild(orderIdContainer);
                topDiv.appendChild(dateDiv);

                // Middle row: Grid layout for alignment
                const middleDiv = document.createElement("div");
                middleDiv.className = "grid grid-cols-1 sm:grid-cols-4 items-center gap-4";

                // Details (Category & Reason)
                const detailsDiv = document.createElement("div");
                detailsDiv.className = "space-y-1";

                const categoryDiv = document.createElement("div");
                categoryDiv.className = "font-semibold text-gray-800 text-base";
                categoryDiv.textContent = item.Category || "Return";

                const reasonDiv = document.createElement("div");
                reasonDiv.className = "text-sm text-gray-600";
                reasonDiv.textContent = "Reason: ";

                const reasonSpan = document.createElement("span");
                reasonSpan.className = "text-gray-800";
                reasonSpan.textContent = item.ReturnReason || "--";
                reasonDiv.appendChild(reasonSpan);

                detailsDiv.appendChild(categoryDiv);
                detailsDiv.appendChild(reasonDiv);

                // Item Count Badge
                const countDiv = document.createElement("div");
                const badgeCount = document.createElement("div");
                badgeCount.className = "inline-block text-sm font-medium text-gray-700 bg-gray-100 px-3 py-1 rounded-md";
                badgeCount.textContent = `${totalQuantity} item${totalQuantity > 1 ? "s" : ""}`;
                countDiv.appendChild(badgeCount);

                // Status Badge
                const statusWrapper = document.createElement("div");
                const statusBadge = document.createElement("span");
                statusBadge.className = `inline-block px-3 py-1 text-xs font-semibold rounded-full ${item.Status === "Rejected"
                    ? "bg-red-100 text-red-700"
                    : item.Status === "Approved"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }`;
                statusBadge.textContent = item.Status || "Pending";
                statusWrapper.appendChild(statusBadge);

                // Action Button
                const buttonWrapper = document.createElement("div");
                buttonWrapper.className = "sm:text-right";
                const respondButton = document.createElement("button");
                respondButton.className = "bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-5 py-2 rounded-md shadow-sm transition-colors";
                respondButton.textContent = "Respond";

                // Open sidebar with specific item data on click
                respondButton.onclick = function () {
                    openRespondSidebar(item, parsedItems);
                };
                buttonWrapper.appendChild(respondButton);

                // Assemble grid
                middleDiv.appendChild(detailsDiv);
                middleDiv.appendChild(countDiv);
                middleDiv.appendChild(statusWrapper);
                middleDiv.appendChild(buttonWrapper);

                contentWrapper.appendChild(topDiv);
                contentWrapper.appendChild(middleDiv);
                cardDiv.appendChild(contentWrapper);

                containerDiv.appendChild(cardDiv);
            });
        })
        .catch(function (error) {
            console.error("Error fetching returns:", error);
        });
}

// Function to open and populate the sidebar
function openRespondSidebar(item, parsedItems) {
    const sidebar = document.getElementById("respond-sidebar");
    const overlay = document.getElementById("sidebar-overlay");

    // Clear previous sidebar content safely
    sidebar.innerHTML = "";

    // 1. Header Container
    const headerDiv = document.createElement("div");
    headerDiv.className = "flex justify-between items-center px-6 py-4 border-b";

    const titleEl = document.createElement("h2");
    titleEl.className = "text-lg font-semibold text-gray-800";
    titleEl.textContent = "Respond";

    const closeBtn = document.createElement("button");
    closeBtn.className = "text-gray-400 hover:text-gray-600 text-xl font-bold";
    closeBtn.innerHTML = "&times;";
    closeBtn.onclick = closeRespondSidebar;

    headerDiv.appendChild(titleEl);
    headerDiv.appendChild(closeBtn);

    // 2. Body Container
    const bodyDiv = document.createElement("div");
    bodyDiv.className = "p-6 flex-1 overflow-y-auto space-y-6";

    // Items Box Container
    const itemsBox = document.createElement("div");
    itemsBox.className = "space-y-4";

    const renderItemList = (title, list) => {
        if (!list || list.length === 0) return;

        const sectionHeading = document.createElement("div");
        sectionHeading.className = "text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2";
        sectionHeading.textContent = title;
        itemsBox.appendChild(sectionHeading);

        list.forEach(i => {
            const itemRow = document.createElement("div");
            itemRow.className = "flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-100 text-sm mb-2";

            const leftGroup = document.createElement("div");
            leftGroup.className = "flex items-center gap-3";

            const imgPlaceholder = document.createElement("div");
            imgPlaceholder.className = "w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500 font-medium";
            imgPlaceholder.textContent = "Img";

            const infoGroup = document.createElement("div");

            const nameEl = document.createElement("div");
            nameEl.className = "font-medium text-gray-800";
            nameEl.textContent = i.item_name || "Unknown Item";

            const detailsEl = document.createElement("div");
            detailsEl.className = "text-xs text-gray-500";
            detailsEl.textContent = `ID: ${i.item_id}`;

            infoGroup.appendChild(nameEl);
            infoGroup.appendChild(detailsEl);

            leftGroup.appendChild(imgPlaceholder);
            leftGroup.appendChild(infoGroup);

            const qtyEl = document.createElement("div");
            qtyEl.className = "text-gray-600 font-medium";
            qtyEl.textContent = `x ${i.item_quantity || i.quantity || 0}`;

            itemRow.appendChild(leftGroup);
            itemRow.appendChild(qtyEl);
            itemsBox.appendChild(itemRow);
        });
    };

    renderItemList("Returned Items", parsedItems);

    if (item.Category && item.Category.toLowerCase() === 'exchange') {
        let replacementList = [];
        try {
            replacementList = typeof item.ReplacementItems === 'string'
                ? JSON.parse(item.ReplacementItems || '[]')
                : (item.ReplacementItems || []);
        } catch (e) {
            replacementList = [];
        }
        renderItemList("Replacement Items", replacementList);
    }

    if (itemsBox.children.length === 0) {
        const noItemsEl = document.createElement("div");
        noItemsEl.className = "text-sm text-gray-500";
        noItemsEl.textContent = "No items specified";
        itemsBox.appendChild(noItemsEl);
    }

    // Action Options Container
    const actionOptionsDiv = document.createElement("div");
    actionOptionsDiv.className = "space-y-4 pt-2";

    // Refund/Approve option label
    const refundLabel = document.createElement("label");
    refundLabel.className = "flex items-center gap-3 cursor-pointer";

    const refundRadio = document.createElement("input");
    refundRadio.type = "radio";
    refundRadio.name = "responseAction";
    refundRadio.value = "refund";
    refundRadio.className = "w-4 h-4 text-teal-600 focus:ring-teal-500";
    refundRadio.checked = true;

    const refundText = document.createElement("span");
    refundText.className = "text-sm font-medium text-gray-800";
    refundText.textContent = item.Category && item.Category.toLowerCase() === 'exchange' ? "Approve Exchange" : "Issue refund";

    refundLabel.appendChild(refundRadio);
    refundLabel.appendChild(refundText);

    // Reject option label
    const rejectLabel = document.createElement("label");
    rejectLabel.className = "flex items-center gap-3 cursor-pointer";

    const rejectRadio = document.createElement("input");
    rejectRadio.type = "radio";
    rejectRadio.name = "responseAction";
    rejectRadio.value = "reject";
    rejectRadio.className = "w-4 h-4 text-teal-600 focus:ring-teal-500";

    const rejectText = document.createElement("span");
    rejectText.className = "text-sm font-medium text-gray-800";
    rejectText.textContent = "Reject";

    rejectLabel.appendChild(rejectRadio);
    rejectLabel.appendChild(rejectText);

    actionOptionsDiv.appendChild(refundLabel);
    actionOptionsDiv.appendChild(rejectLabel);

    // Rejection Reason Textarea Container (hidden by default, shown when Reject is selected)
    const reasonContainer = document.createElement("div");
    reasonContainer.id = "rejection-reason-container";
    reasonContainer.className = "space-y-1.5 hidden pt-2";

    const reasonLabel = document.createElement("label");
    reasonLabel.className = "block text-xs font-semibold text-gray-600 uppercase tracking-wider";
    reasonLabel.textContent = "Reason for Rejection";

    const reasonTextarea = document.createElement("textarea");
    reasonTextarea.id = "rejection-reason-input";
    reasonTextarea.className = "w-full p-2.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500";
    reasonTextarea.rows = 3;
    reasonTextarea.placeholder = "Enter the reason for rejection...";

    reasonContainer.appendChild(reasonLabel);
    reasonContainer.appendChild(reasonTextarea);
    actionOptionsDiv.appendChild(reasonContainer);

    // Toggle visibility of the rejection textarea based on radio selection
    refundRadio.onchange = () => {
        if (refundRadio.checked) reasonContainer.classList.add("hidden");
    };
    rejectRadio.onchange = () => {
        if (rejectRadio.checked) reasonContainer.classList.remove("hidden");
    };

    bodyDiv.appendChild(itemsBox);
    bodyDiv.appendChild(actionOptionsDiv);

    // 3. Footer Buttons Container
    const footerDiv = document.createElement("div");
    footerDiv.className = "px-6 py-4 border-t flex justify-end gap-3 bg-gray-50";

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "px-5 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50";
    cancelBtn.textContent = "Cancel";
    cancelBtn.onclick = closeRespondSidebar;

    const submitBtn = document.createElement("button");
    submitBtn.className = "px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-md text-sm font-medium shadow-sm";
    submitBtn.textContent = "Respond";
    submitBtn.onclick = function () {
        const selectedAction = document.querySelector('input[name="responseAction"]:checked').value;
        const rejectionReason = document.getElementById("rejection-reason-input").value;

        // Pass both action and rejection reason (if rejected) to submit handler
        submitResponse(item.ReturnID, selectedAction, rejectionReason);
    };

    footerDiv.appendChild(cancelBtn);
    footerDiv.appendChild(submitBtn);

    sidebar.appendChild(headerDiv);
    sidebar.appendChild(bodyDiv);
    sidebar.appendChild(footerDiv);

    overlay.classList.remove("hidden");
    setTimeout(() => {
        sidebar.classList.remove("translate-x-full");
    }, 10);
}

// Function to close sidebar
function closeRespondSidebar() {
    const sidebar = document.getElementById("respond-sidebar");
    const overlay = document.getElementById("sidebar-overlay");

    sidebar.classList.add("translate-x-full");
    overlay.classList.add("hidden");
}

// Handle final submission from sidebar
function submitResponse(returnID, selectedAction, rejectionReason) {
    // If action is refund/approve, map it to 'Approved', otherwise 'Rejected'
    const status = selectedAction === 'refund' ? 'Approved' : 'Rejected';
    const reason = status === 'Rejected' ? (rejectionReason || '--') : '--';

    const payload = {
        returnID: returnID,
        status: status,
        reason: reason
    };

    console.log(`Submitting response for ${returnID}:`, payload);

    fetch('/returns/updateReturnStatus', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    })
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Failed to update return status");
            }
            return response.json();
        })
        .then(function (data) {
            closeRespondSidebar();
            // Refresh the returns list to reflect the updated status
            fetchReturns();
        })
        .catch(function (error) {
            console.error("Error updating return status:", error);
        });
}

// Load navbar and fetch returns data when the page is fully loaded.
document.addEventListener("DOMContentLoaded", function () {
    fetch('./components/navbar.html')
        .then(response => response.text())
        .then(data => {
            document.getElementById('navbar-placeholder').innerHTML = data;
        });
    fetchReturns();
});