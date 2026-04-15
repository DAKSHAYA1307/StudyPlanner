const express = require('express');
const auth = require('../middleware/auth');
const Note = require('../models/Note');

const router = express.Router();
router.use(auth);

router.get('/', async (req, res) => {
  try {
    const notes = await Note.find({ user: req.user.id }).sort({ updatedAt: -1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, body, tags } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    const note = new Note({
      user: req.user.id,
      title,
      body: body || '',
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(' ').map(t => t.trim()).filter(Boolean) : [])
    });
    await note.save();
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const update = { ...req.body, updatedAt: Date.now() };
    if (update.tags && !Array.isArray(update.tags)) {
      update.tags = update.tags.split(' ').map(t => t.trim()).filter(Boolean);
    }
    const note = await Note.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, update, {
      new: true
    });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
