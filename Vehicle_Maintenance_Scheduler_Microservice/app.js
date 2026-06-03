require('dotenv').config();
const express = require('express');
const axios = require('axios');
const { requestMonitor, errorCatcher } = require('../logging_middleware/middleware');
const CentralLogger = require('../logging_middleware/logger');

const app = express();
const PORT = process.env.PORT || 5000;

const customLogger = new CentralLogger(process.env.CENTRAL_SYSTEM_TOKEN);

app.use(express.json());
app.use(requestMonitor);

const getNotificationWeight = (type) => {
    switch (type ? type.toLowerCase() : '') {
        case 'placement': return 3;
        case 'result': return 2;
        case 'event': return 1;
        default: return 0;
    }
};

app.get('/api/priority-inbox', async (req, res) => {
    const n = parseInt(req.query.limit) || 10;
    const filterPast7Days = req.query.recent === 'true'; 

    try {
        const response = await axios.get('http://4.224.186.213/evaluation-service/notifications', {
            headers: { 'Authorization': `Bearer ${process.env.CENTRAL_SYSTEM_TOKEN}` }
        });

        let list = response.data.notifications || [];

        if (filterPast7Days) {
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            list = list.filter(item => {
                const itemDate = new Date(item.Timestamp || item.timestamp);
                return itemDate >= sevenDaysAgo;
            });
        }

        let sortedInbox = list.sort((a, b) => {
            const readA = a.isRead !== undefined ? a.isRead : false;
            const readB = b.isRead !== undefined ? b.isRead : false;
            if (readA !== readB) return readA ? 1 : -1;

            const weightA = getNotificationWeight(a.Type || a.type);
            const weightB = getNotificationWeight(b.Type || b.type);
            if (weightA !== weightB) return weightB - weightA;

            const timeA = new Date(a.Timestamp || a.timestamp || 0);
            const timeB = new Date(b.Timestamp || b.timestamp || 0);
            return timeB - timeA;
        });

        const payloadResult = sortedInbox.slice(0, n);

        await customLogger.sendLog('backend', 'info', 'service', `Computed priority matrix for ${n} array items.`);
        
        res.status(200).json({
            success: true,
            totalCalculated: list.length,
            limit: n,
            data: payloadResult
        });

    } catch (error) {
        await customLogger.sendLog('backend', 'error', 'service', `Critical algorithm execution fail: ${error.message}`);
        res.status(500).json({ error: 'Failed to balance execution data over notification service engine layers.' });
    }
});

app.get('/api/debug-crash', (req, res) => {
    throw new Error('Simulation of an unhandled backend architecture core processing panic.');
});

app.use(errorCatcher);
app.listen(PORT, () => console.log(`Notification system actively parsing parameters on cluster segment port ${PORT}`));