import { Server } from 'socket.io';

let socket = null; // Declare socket variable

function socketSetup(server) {
    socket = new Server(server, {
        cors: {
            origin: '*', // Allow all origins for testing purposes
            methods: ['GET', 'POST'],
        },
    });

    socket.on('connection', (socket) => { // Crete connection with client side
        console.log("Connected to client");
    });
};

export { socket, socketSetup }; // Export the socket variable and socketSetup function