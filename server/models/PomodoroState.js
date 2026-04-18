const mongoose = require('mongoose');

const ModeSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'work' },
    label: { type: String, default: 'Work' },
    minutes: { type: Number, default: 25 }
  },
  { _id: false }
);

const ActiveSessionSchema = new mongoose.Schema(
  {
    mode: { type: String },
    task: { type: String, default: '' },
    startedAt: { type: Date },
    plannedSeconds: { type: Number, default: 1500 }
  },
  { _id: false }
);

const SessionSchema = new mongoose.Schema(
  {
    mode: { type: String, required: true },
    task: { type: String, default: '' },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, required: true },
    durationSeconds: { type: Number, required: true }
  },
  { _id: false }
);

const EventLogSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    message: { type: String, required: true },
    at: { type: Date, required: true }
  },
  { _id: false }
);

const PomodoroStateSchema = new mongoose.Schema({
  user: { type: mongoose.Types.ObjectId, ref: 'User', required: true, unique: true },
  mode: { type: ModeSchema, default: () => ({ key: 'work', label: 'Work', minutes: 25 }) },
  secondsRemaining: { type: Number, default: 1500 },
  running: { type: Boolean, default: false },
  deadlineAt: { type: Date, default: null },
  activeSession: { type: ActiveSessionSchema, default: null },
  recentSessions: { type: [SessionSchema], default: [] },
  eventLog: { type: [EventLogSchema], default: [] },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PomodoroState', PomodoroStateSchema);
