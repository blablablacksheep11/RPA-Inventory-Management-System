import 'dotenv/config';
import sheetdb from 'sheetdb-node';

// create a config file
var config = {
    address: process.env.SHEETDB_API_URL,
};

// Create new client
var client = sheetdb(config);

export default client;