const express = require('express');
const auth = require('../middleware/auth');
const Event = require('../models/Event');

const router = express.Router();
router.use(auth);

router.get('/', async (req, res) => {
  try {
    const events = await Event.find({ user: req.user.id }).sort({ day: 1, start: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, day, start, end, color, notes } = req.body;
    if (!title || !day || !start || !end) return res.status(400).json({ error: 'Title, day, start, end are required' });
    const event = new Event({
      user: req.user.id,
      title,
      day,
      start,
      end,
      color: color || '#7c3aed',
      notes: notes || ''
    });
    await event.save();
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const event = await Event.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, req.body, { new: true });
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const event = await Event.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
