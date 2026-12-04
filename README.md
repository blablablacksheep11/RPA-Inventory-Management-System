# Stocker – RPA-Based Inventory Management System

Stocker is a web-based inventory management system integrated with Robotic Process Automation (RPA) using UiPath. The system aims to reduce manual inventory management tasks by automating purchase order processing, stock-in, stock-out, and customer return processing.

The system integrates a web application, backend services, Google Sheets (through SheetDB), and UiPath workflows to streamline inventory operations.

## Features

- **Purchase Order Processing:** Digitises purchase order documents, extracts relevant item information, validates item records, and performs stock-in operations.
- **Order Processing:** Processes sales orders and deducts the corresponding quantities from inventory.
- **Customer Return Processing:** Evaluates customer return and exchange requests against predefined company policies.
- **Human Intervention:** Allows the System Administrator to review return requests that require further inspection or approval.
- **Inventory Management:** Retrieves and displays inventory information through the web application.
- **Stock Adjustment:** Updates inventory quantities based on approved return or exchange requests.
- **Processing Logs:** Records inventory processing activities for tracking and accountability.

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| CSS Framework | Tailwind CSS |
| Backend | Node.js, Express.js |
| Real-time Communication | Socket.IO |
| Automation | UiPath Studio |
| Data Storage | Google Sheets |
| Data Integration | SheetDB API |
| Document Processing | UiPath OCR |
| Return Policy Evaluation | UiPath Context Grounding |
| Data Exchange | JSON |

## System Requirements

Before setting up the project, ensure the following software is installed:

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org/) (Node.js 22 recommended)
- npm (included with Node.js)
- [Visual Studio Code](https://code.visualstudio.com/) (recommended)
- [UiPath Studio](https://www.uipath.com/product/studio) (required to execute the automation workflows)
- A web browser
- Access to the configured Google Sheets and SheetDB API

## 1. Clone the Repository

Open a terminal or command prompt and execute:

```bash
git clone https://github.com/blablablacksheep11/RPA-Inventory-Management-System.git
```

Navigate to the project directory:

```bash
cd RPA-Inventory-Management-System
```

The repository contains two main components:

```text
RPA-Inventory-Management-System/
├── uipath/                 # UiPath automation project
└── web/                    # Web application
    ├── client/             # Frontend files
    ├── server/             # Express.js backend
    ├── package.json        # Node.js dependencies
    └── package-lock.json
```

## 2. Set Up the Web Application

### Step 1: Navigate to the Web Directory

```bash
cd web
```

### Step 2: Install Dependencies

Install the required Node.js packages:

```bash
npm install
```

This installs the dependencies specified in `package.json`.

### Step 3: Configure Environment Variables

Create a `.env` file inside the `web` directory.

```text
web/
├── .env
├── package.json
├── client/
└── server/
```

Add the following environment variable:

```env
SHEETDB_API_URL=https://sheetdb.io/api/v1/YOUR_API_ID
```

Replace `YOUR_API_ID` with the actual SheetDB API endpoint associated with your Google Sheets document.

**Important:**

- Do not upload your `.env` file or API credentials to GitHub.
- Ensure the SheetDB API has the necessary read and write permissions.
- The Google Sheets document must contain the required worksheets and corresponding column structures.

The system uses Google Sheets to store and manage item, inventory, order, and return records. Ensure that the worksheet names and column structures match those expected by the application and UiPath workflows.

### Step 4: Start the Web Application

Navigate to the `server` directory:

```bash
cd server
```

Run the following command from the `web` directory:

```bash
npm run dev
```

Once the server starts successfully, open your browser and navigate to:

```text
http://localhost:3000
```

The web application should now be accessible locally.

To stop the application, press `Ctrl + C` in the terminal.

## 3. Set Up the UiPath Automation Project

### Step 1: Open the UiPath Project

1. Launch UiPath Studio.
2. Select **Open Local Project**.
3. Navigate to the cloned repository.
4. Open the `uipath` directory and locate the UiPath project.
5. Open the project using UiPath Studio.

Open `Main.xaml` as the main entry workflow.

### Step 2: Restore Dependencies

When the project is opened, UiPath Studio should restore the required activity packages based on the project's `project.json` configuration.

Ensure that the required UiPath activity packages are successfully installed before executing the workflows.

### Step 3: Configure Required Connections and Credentials

Ensure that the external services and credentials used by the automation workflows are configured correctly. These may include:

- Google Sheets access and the required integration connections.
- Gemini API credentials for return policy evaluation.
- Any other credentials or configuration values referenced by the UiPath workflows.

Do not commit API keys, passwords, or other sensitive credentials to the repository.

### Step 4: Verify the Input and Output Directories

The automation workflows use designated directories to receive and organise documents and JSON files.

Ensure that the required directories exist and that the configured folder paths are accessible.

The processing structure includes:

- `Input` – Files waiting to be processed.
- `Processing` – Files currently being processed.
- `Completed` – Files that have completed processing.

The input directories are organised according to the respective processing modules, including purchase orders, sales orders, and customer returns.

**Important:** The backend generates order and return JSON files for the UiPath workflows. Ensure that the configured backend file paths and UiPath monitoring paths refer to the same directories.

### Step 5: Execute the Automation

1. Open `Main.xaml` in UiPath Studio.
2. Ensure the required connections and configurations are available.
3. Click **Run** to execute the main workflow.
4. The workflow monitors the configured input directories and routes detected files to their corresponding processing workflows.

The automation modules include:

- Purchase Order Processing
- Order Processing
- Return Processing
- Stock Adjustment

For testing individual modules, the corresponding workflow can also be opened and executed separately, provided its required input data and dependencies are available.

## 4. Running the Complete System

Both the web application and UiPath automation project must be available for the complete system to operate.

### Step 1: Start the Web Application

Open a terminal:

```bash
cd RPA-Inventory-Management-System/web/server
npm run dev
```

### Step 2: Open the Web Application

Navigate to:

```text
http://localhost:3000
```

### Step 3: Start the UiPath Automation

Open the UiPath project in UiPath Studio and execute `Main.xaml`.

### Step 4: Test the System

Once both components are running, the following operations can be tested:

| Module | How to Test |
|---|---|
| Purchase Order Processing | Place a purchase order PDF into the configured PO input directory. |
| Order Processing | Submit an order through the web application. |
| Customer Return Processing | Submit a return or exchange request through the customer return interface. |
| Return Review and Approval | Review requests requiring human intervention through the administrator interface. |
| Inventory Updates | Observe the inventory quantities after the corresponding automation has completed. |

The backend communicates with UiPath through the designated input directories and JSON files. UiPath processes these files and updates the inventory records through the configured integrations.

## 5. Troubleshooting

### `npm install` Fails

Ensure that Node.js and npm are installed correctly.

Check the installed versions:

```bash
node --version
npm --version
```

If necessary, reinstall the dependencies:

```bash
npm install
```

### Environment Variable Is Undefined

Ensure that:

- The `.env` file is located inside the `web` directory.
- The variable name is exactly `SHEETDB_API_URL`.
- The SheetDB API endpoint is valid.
- The backend is restarted after modifying the `.env` file.

### Unable to Retrieve Inventory Data

Check whether:

- The SheetDB API endpoint is accessible.
- The Google Sheets document contains the required worksheets.
- The worksheet names and column names match the expected structure.
- The API has the necessary permissions.

### UiPath Cannot Detect Input Files

Check whether:

- The automation workflow is running.
- The input directory exists.
- The backend and UiPath workflows use the same directory paths.
- The application has permission to access the required directories.

### Tailwind CSS Changes Are Not Reflected

Ensure that the Tailwind CSS watch process is running. The `npm run dev` command should start the development processes configured in the project's `package.json`.

## 6. Important Notes

- This project is intended for local development and academic demonstration.
- The web application requires a valid SheetDB API endpoint to retrieve and update inventory records.
- UiPath Studio is required to execute the RPA workflows.
- The automation workflows depend on the configured external integrations and credentials.
- Ensure that all required directories and configuration values are available before running the complete system.
- Do not commit `.env` files, API keys, or other sensitive information to GitHub.

## Author

Developed as an academic project focusing on the application of Robotic Process Automation in inventory management.

**Repository:**  
https://github.com/blablablacksheep11/RPA-Inventory-Management-System
