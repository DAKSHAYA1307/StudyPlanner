const express = require('express');
const auth = require('../middleware/auth');
const PomodoroState = require('../models/PomodoroState');

const router = express.Router();
router.use(auth);

const RECENT_LIMIT = 8;
const EVENT_LIMIT = 20;
const DEFAULT_MODE = { key: 'work', label: 'Work', minutes: 25 };

const toMode = (input) => {
  const key = String(input?.key || DEFAULT_MODE.key);
  const label = String(input?.label || DEFAULT_MODE.label);
  const minutes = Number(input?.minutes || DEFAULT_MODE.minutes);
  return {
    key,
    label,
    minutes: Number.isFinite(minutes) && minutes > 0 ? minutes : DEFAULT_MODE.minutes
  };
};

const nowIso = () => new Date();

const pushLog = (state, type, message) => {
  state.eventLog = [{ type, message, at: nowIso() }, ...(state.eventLog || [])].slice(0, EVENT_LIMIT);
};

const completeIfExpired = (state) => {
  if (!state.running || !state.deadlineAt) return;

  if (new Date(state.deadlineAt).getTime() > Date.now()) return;

  const finishedAt = nowIso();
  const active = state.activeSession;
  const modeLabel = active?.mode || state.mode?.label || DEFAULT_MODE.label;

  if (active) {
    state.recentSessions = [
      {
        mode: modeLabel,
        task: active.task || '',
        startedAt: active.startedAt || finishedAt,
        finishedAt,
        durationSeconds: active.plannedSeconds || (state.mode?.minutes || DEFAULT_MODE.minutes) * 60
      },
      ...(state.recentSessions || [])
    ].slice(0, RECENT_LIMIT);
  }

  state.running = false;
  state.deadlineAt = null;
  state.secondsRemaining = 0;
  state.activeSession = null;
  pushLog(state, 'completed', `${modeLabel} session completed`);
};

const getResponseState = (state) => {
  const remainingSeconds = state.running && state.deadlineAt
    ? Math.max(0, Math.ceil((new Date(state.deadlineAt).getTime() - Date.now()) / 1000))
    : state.secondsRemaining;

  return {
    mode: state.mode,
    running: state.running,
    secondsRemaining: state.secondsRemaining,
    remainingSeconds,
    deadlineAt: state.deadlineAt,
    activeSession: state.activeSession,
    recentSessions: state.recentSessions || [],
    eventLog: state.eventLog || []
  };
};

const getState = async (userId) => {
  let state = await PomodoroState.findOne({ user: userId });
  if (!state) {
    state = await PomodoroState.create({
      user: userId,
      mode: DEFAULT_MODE,
      secondsRemaining: DEFAULT_MODE.minutes * 60,
      running: false,
      deadlineAt: null,
      activeSession: null,
      recentSessions: [],
      eventLog: []
    });
  }
  return state;
};

router.get('/', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);
    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/start', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);

    const mode = toMode(req.body.mode || state.mode);
    const seconds = Number(req.body.seconds) > 0 ? Number(req.body.seconds) : mode.minutes * 60;
    const task = String(req.body.task || '').trim();

    state.mode = mode;
    state.secondsRemaining = seconds;
    state.running = true;
    state.deadlineAt = new Date(Date.now() + seconds * 1000);
    state.activeSession = {
      mode: mode.label,
      task,
      startedAt: nowIso(),
      plannedSeconds: seconds
    };
    pushLog(state, 'started', `${mode.label} started`);
    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/pause', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);

    if (state.running && state.deadlineAt) {
      state.secondsRemaining = Math.max(0, Math.ceil((new Date(state.deadlineAt).getTime() - Date.now()) / 1000));
      state.running = false;
      state.deadlineAt = null;
      pushLog(state, 'paused', `${state.mode.label} paused at ${state.secondsRemaining}s`);
    }

    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/resume', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);

    if (!state.running && state.secondsRemaining > 0) {
      state.running = true;
      state.deadlineAt = new Date(Date.now() + state.secondsRemaining * 1000);
      if (!state.activeSession) {
        state.activeSession = {
          mode: state.mode.label,
          task: '',
          startedAt: nowIso(),
          plannedSeconds: state.secondsRemaining
        };
      }
      pushLog(state, 'resumed', `${state.mode.label} resumed`);
    }

    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/mode', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);

    const mode = toMode(req.body.mode);
    state.mode = mode;
    state.running = false;
    state.deadlineAt = null;
    state.secondsRemaining = mode.minutes * 60;
    state.activeSession = null;
    pushLog(state, 'mode-change', `Switched to ${mode.label}`);

    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/reset', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);

    state.running = false;
    state.deadlineAt = null;
    state.secondsRemaining = (state.mode?.minutes || DEFAULT_MODE.minutes) * 60;
    state.activeSession = null;
    pushLog(state, 'reset', `${state.mode.label} reset`);

    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/skip', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);

    const nextMode = toMode(req.body.nextMode || req.body.mode || DEFAULT_MODE);
    const previousLabel = state.mode?.label || DEFAULT_MODE.label;

    state.mode = nextMode;
    state.running = false;
    state.deadlineAt = null;
    state.secondsRemaining = nextMode.minutes * 60;
    state.activeSession = null;
    pushLog(state, 'skipped', `Skipped ${previousLabel} and switched to ${nextMode.label}`);

    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/complete', async (req, res) => {
  try {
    const state = await getState(req.user.id);
    completeIfExpired(state);

    if (state.activeSession) {
      const finishedAt = nowIso();
      const active = state.activeSession;

      state.recentSessions = [
        {
          mode: active.mode || state.mode.label,
          task: active.task || '',
          startedAt: active.startedAt || finishedAt,
          finishedAt,
          durationSeconds: active.plannedSeconds || (state.mode.minutes * 60)
        },
        ...(state.recentSessions || [])
      ].slice(0, RECENT_LIMIT);

      state.running = false;
      state.deadlineAt = null;
      state.secondsRemaining = 0;
      state.activeSession = null;
      pushLog(state, 'completed', `${state.mode.label} session completed`);
    }

    state.updatedAt = nowIso();
    await state.save();
    res.json(getResponseState(state));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
