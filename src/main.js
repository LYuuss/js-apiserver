#!/usr/bin/env node

/**
 * Module dependencies.
 */

import app from './app.js';
import Debug from 'debug';
const debug = Debug('js-apiserver:server');
import http from 'node:http';
import { seedCharacters } from './seeds/characters.js';
import { argv } from 'node:process';

/**
 * Get port from environment and store in Express.
 */

var port = normalizePort(process.env.PORT || '3000');
app.set('port', port);

/**
 * Create HTTP server.
 */

var server = http.createServer(app);
/**
 * Initialize data
 */
import fs from 'node:fs/promises';

import {
    getDataDirectory,
    getCharactersFilePath,
    getPicturesDirectory
} from './config/dataPaths.js';

await fs.mkdir(getDataDirectory(), {
    recursive: true
});

try {
    await fs.writeFile(
        getCharactersFilePath(),
        '[]',
        { flag: 'wx' }
    );
} catch (error) {
    if (error.code !== 'EEXIST') {
        throw error;
    }
}

try {
    await fs.writeFile(
        getPicturesDirectory(),
        '[]',
        { flag: 'wx' }
    );
} catch (error) {
    if (error.code !== 'EEXIST') {
        throw error;
    }
}

if (argv.includes('--seeds')) {
    await seedCharacters();
}
/**
 * Listen on provided port, on all network interfaces.
 */

server.listen(port);
server.on('error', onError);
server.on('listening', onListening);

/**
 * Normalize a port into a number, string, or false.
 */

function normalizePort(val) {
  var port = parseInt(val, 10);

  if (isNaN(port)) {
    // named pipe
    return val;
  }

  if (port >= 0) {
    // port number
    return port;
  }

  return false;
}

/**
 * Event listener for HTTP server "error" event.
 */

function onError(error) {
  if (error.syscall !== 'listen') {
    throw error;
  }

  var bind = typeof port === 'string'
    ? 'Pipe ' + port
    : 'Port ' + port;

  // handle specific listen errors with friendly messages
  switch (error.code) {
    case 'EACCES':
      console.error(bind + ' requires elevated privileges');
      process.exit(1);
      break;
    case 'EADDRINUSE':
      console.error(bind + ' is already in use');
      process.exit(1);
      break;
    default:
      throw error;
  }
}

/**
 * Event listener for HTTP server "listening" event.
 */

function onListening() {
  var addr = server.address();
  var bind = typeof addr === 'string'
    ? 'pipe ' + addr
    : 'port ' + addr.port;
  debug('Listening on ' + bind);
}
