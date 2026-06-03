require('dotenv').config();
const express = require('express');
const axios = require('axios');
const { requestMonitor, errorCatcher } = require('../logging_middleware/middleware');
const CentralLogger = require('../logging_middleware/logger');

const app = express();
const PORT = process.env.PORT || 5000;

const customLogger = new CentralLogger(process.env.CENTRAL_SYSTEM_TOKEN);


let notificationsTable = [
    {
        id: "1",
        userId: "user_01",
        type: "info",
        title: "Welcome!",
        message: "Thanks for joining our notification system.",
        isRead: false
    }
];

app.use(express.json());
app.use(requestMonitor);


const getPriorityWeight = (type) => {
    switch (type ? type.toLowerCase() : '') {
        case 'placement': return 3;
        case 'result': return 2;
        case 'event': return 1;
        default: return 0;
    }
};


app.get('/api/priority-inbox', async (req, res) => {
    const n = parseInt(req.query.limit) || 10; 

    try {
       
        const response = await axios.get('http://4.224.186.213/evaluation-service/notifications', {
            headers: {
                'Authorization': `Bearer ${process.env.CENTRAL_SYSTEM_TOKEN}`
            }
        });

        let rawList = response.data.notifications || [];

     
        let processResult = rawList.sort((a, b) => {
          
            const readA = a.isRead || false;
            const readB = b.isRead || false;
            if (readA !== readB) {
                return readA ? 1 : -1; 
            }

            // Priority Rule 2: Dynamic weight ranking algorithm
            const weightA = getPriorityWeight(a.Type || a.type);
            const weightB = getPriorityWeight(b.Type || b.type);
            if (weightA !== weightB) {
                return weightB - weightA;
            }

            
            const epochA = new Date(a.Timestamp || a.timestamp);
            const epochB = new Date(b.Timestamp || b.timestamp);
            return epochB - epochA; 
        });

        
        const targetedInbox = processResult.slice(0, n);

        await customLogger.sendLog('backend', 'info', 'service', `Successfully computed priority logs structure tree for size constraint: ${n}`);

        res.status(200).json({
            success: true,
            recordsCalculated: rawList.length,
            limitApplied: n,
            notifications: targetedInbox
        });

    } catch (error) {
        await customLogger.sendLog('backend', 'error', 'service', `Failed priority structure calculation stream: ${error.message}`);
        res.status(500).json({ error: 'Failed to process prioritization sorting layers over external entities.' });
    }
});


app.post('/api/notifications', async (req, res) => {
    const { userId, type, title, message } = req.body;

    if (!userId || !type || !title || !message) {
        await customLogger.sendLog('backend', 'warn', 'controller', 'Validation Failed: Missing required fields');
        return res.status(400).json({ error: 'Missing parameters: userId, type, title, and message are required' });
    }

    const newNotification = {
        id: String(Date.now()), 
        userId,
        type,
        title,
        message,
        isRead: false
    };

    notificationsTable.push(newNotification);
    await customLogger.sendLog('backend', 'info', 'service', `Notification ${newNotification.id} successfully created for ${userId}`);
    res.status(201).json({ success: true, data: newNotification });
});

app.get('/api/notifications/:userId', async (req, res) => {
    const { userId } = req.params;
    const userNotifications = notificationsTable.filter(item => item.userId === userId);
    await customLogger.sendLog('backend', 'info', 'repository', `Fetched ${userNotifications.length} notifications for user: ${userId}`);
    res.status(200).json({ success: true, data: userNotifications });
});

app.patch('/api/notifications/:id/read', async (req, res) => {
    const { id } = req.params;
    const item = notificationsTable.find(item => item.id === id);

    if (!item) {
        await customLogger.sendLog('backend', 'warn', 'controller', `Update failed: Target ID ${id} not found`);
        return res.status(404).json({ error: 'Notification record not found' });
    }

    item.isRead = true;
    await customLogger.sendLog('backend', 'info', 'service', `Notification state updated to read for ID: ${id}`);
    res.status(200).json({ success: true, data: item });
});

app.delete('/api/notifications/:id', async (req, res) => {
    const { id } = req.params;
    const index = notificationsTable.findIndex(item => item.id === id);

    if (index === -1) {
        await customLogger.sendLog('backend', 'warn', 'controller', `Deletion failed: Target ID ${id} does not exist`);
        return res.status(404).json({ error: 'Notification record not found' });
    }

    notificationsTable.splice(index, 1);
    await customLogger.sendLog('backend', 'info', 'cache', `Successfully purged item ${id} from database storage layer`);
    res.status(200).json({ success: true, message: 'Notification deleted successfully' });
});

app.get('/api/debug-crash', (req, res) => {
    throw new Error('Simulation of an unhandled backend architecture core processing panic.');
});

app.use(errorCatcher);

app.listen(PORT, () => {
    console.log(`Notification backend server actively listening on port ${PORT}`);
});