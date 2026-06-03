const CentralLogger = require('./logger');

const logger = new CentralLogger(process.env.CENTRAL_SYSTEM_TOKEN);


function requestMonitor(req, res, next) {
    const startTime = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const logMessage = `${req.method} ${req.originalUrl} - Status: ${res.statusCode} (${duration}ms)`;

        // Status code ke hisab se level decide karo
        let level = 'info';
        if (res.statusCode >= 500) level = 'error';
        else if (res.statusCode >= 400) level = 'warn';

        logger.sendLog('backend', level, 'middleware', logMessage);
    });

    next();
}

function errorCatcher(err, req, res, next) {
    const errorMessage = err.message || 'Something went wrong on the server';
    
    logger.sendLog('backend', 'fatal', 'handler', `Server Crash: ${errorMessage}`);
    
    res.status(500).json({ error: 'Internal Server Error' });
}

module.exports = { requestMonitor, errorCatcher };