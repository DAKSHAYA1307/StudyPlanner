const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Reminder = require('../models/Reminder');
const Note = require('../models/Note');
const Event = require('../models/Event');

dotenv.config();

const run = async () => {
  await connectDB();
  await User.deleteMany({});
  await Reminder.deleteMany({});
  await Note.deleteMany({});
  await Event.deleteMany({});

  const password = await bcrypt.hash('planner123', 10);
  const user = await User.create({ name: 'Demo Student', email: 'demo@student.com', password });

  await Reminder.create([
    { user: user._id, title: 'Finish biology notes', date: new Date(), time: '18:00', priority: 'high', category: 'Study' },
    { user: user._id, title: 'Buy stationery', date: new Date(Date.now() + 86400000), time: '10:00', priority: 'low', category: 'Personal' }
  ]);

  await Note.create([
    { user: user._id, title: 'Math Review', body: 'Integration rules:\n- product rule\n- chain rule', tags: ['#math', '#review'] },
    { user: user._id, title: 'History Themes', body: 'Industrial Revolution, World War II, independence movements', tags: ['#history', '#social'] }
  ]);

  await Event.create([
    { user: user._id, title: 'Chemistry Lab', day: 'Monday', start: '09:00', end: '10:30', color: '#e11d48', notes: 'Prepare reagents' },
    { user: user._id, title: 'Study Session', day: 'Wednesday', start: '14:00', end: '15:00', color: '#f59e0b', notes: 'Pomodoro cycles' }
  ]);

  console.log('Seed complete. Login with demo@student.com / planner123');
  process.exit(0);
};

run().catch(err => {
  console.error(err);
  process.exit(1);
});
