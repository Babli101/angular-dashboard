require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
app.use(bodyParser.json());

let Lead;
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB connected'))
    .catch(err => console.error('❌ Mongo error:', err));
  Lead = require('./models/lead');
}

// ✅ Webhook verify
app.get('/facebook/webhook', (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token === VERIFY_TOKEN) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// ✅ Receive webhook data
app.post('/facebook/webhook', async (req, res) => {
  try {
    const entries = req.body.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        if (change.field === 'leadgen' && change.value.leadgen_id) {
          const id = change.value.leadgen_id;
          console.log('📩 Lead ID:', id);

          const token = process.env.PAGE_ACCESS_TOKEN;
          const version = process.env.GRAPH_VERSION || 'v17.0';
          const resp = await axios.get(`https://graph.facebook.com/${version}/${id}`, {
            params: { access_token: token, fields: 'id,created_time,field_data' }
          });
          console.log('✅ Lead data:', resp.data);

          if (Lead) {
            await Lead.create({
              facebook_leadgen_id: resp.data.id,
              created_time: resp.data.created_time,
              field_data: resp.data.field_data,
              raw: resp.data
            });
          }
        }
      }
    }
    res.status(200).send('EVENT_RECEIVED');
  } catch (err) {
    console.error('Webhook error:', err.message);
    res.sendStatus(500);
  }
});

// ✅ Manual fetch route
app.get('/api/fetch-leads', async (req, res) => {
  const formId = req.query.formId;
  if (!formId) return res.status(400).json({ error: 'Missing formId' });

  const token = process.env.PAGE_ACCESS_TOKEN;
  const version = process.env.GRAPH_VERSION || 'v17.0';
  try {
    const resp = await axios.get(`https://graph.facebook.com/${version}/${formId}/leads`, {
      params: { access_token: token, limit: 50 }
    });
    res.json(resp.data);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
