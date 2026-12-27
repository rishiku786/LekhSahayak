require('dotenv').config();
const mongoose = require('mongoose');

// Import Scheduler
const { setupScheduler } = require('./agents/scheduler');
const { createApp } = require('./app');

const { app, server, io } = createApp();

// Database Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/lekhsahayak')
.then(() => {
  console.log('Connected to MongoDB');

  // Initialize scheduler after DB connection
  setupScheduler();
})
.catch((err) => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = { app, server, io };
