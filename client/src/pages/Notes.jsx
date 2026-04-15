import { useEffect, useState } from 'react';
import API from '../api';

const tagList = ['#math', '#science', '#english', '#history'];

const Notes = () => {
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const response = await API.get('/notes');
      setNotes(response.data);
      if (response.data.length) setActiveId(response.data[0]._id);
    } catch (err) {
      setError('Could not load notes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNotes(); }, []);

  const activeNote = notes.find((note) => note._id === activeId) || notes[0] || null;

  const saveNote = async (update) => {
    try {
      const response = await API.put(`/notes/${activeNote._id}`, update);
      setNotes((prev) => prev.map((note) => (note._id === activeNote._id ? response.data : note)));
    } catch (err) {
      setError('Save failed');
    }
  };

  const createNote = async () => {
    try {
      const response = await API.post('/notes', { title: 'New note', body: '', tags: [] });
      setNotes((prev) => [response.data, ...prev]);
      setActiveId(response.data._id);
    } catch (err) {
      setError('Could not create note');
    }
  };

  const filteredNotes = notes.filter((note) => note.title.toLowerCase().includes(search.toLowerCase()) || note.tags.join(' ').includes(search.toLowerCase()));

  return (
    <div className="panel notes-panel">
      <div className="notes-sidebar">
        <div className="notes-header">
          <h1>Notes</h1>
          <button className="button small" onClick={createNote}>New</button>
        </div>
        <input placeholder="Search tags or title" value={search} onChange={(e) => setSearch(e.target.value)} />
        {loading ? <div className="loader">Loading notes...</div> : filteredNotes.map((note) => (
          <button key={note._id} className={`note-link ${note._id === activeId ? 'active' : ''}`} onClick={() => setActiveId(note._id)}>
            <strong>{note.title}</strong>
            <span>{note.tags.join(' ')}</span>
          </button>
        ))}
      </div>
      <div className="notes-editor">
        {error && <p className="error-text">{error}</p>}
        {activeNote ? (
          <>
            <input value={activeNote.title} onChange={(e) => saveNote({ title: e.target.value })} placeholder="Title" />
            <div className="tag-buttons">
              {tagList.map((tag) => (
                <button
                  key={tag}
                  className="button tiny"
                  type="button"
                  onClick={() => saveNote({ tags: Array.from(new Set([...(activeNote.tags || []), tag])) })}
                >{tag}</button>
              ))}
            </div>
            <textarea
              value={activeNote.body}
              onChange={(e) => saveNote({ body: e.target.value })}
              placeholder="Write your note here"
            />
            <div className="note-meta">
              <span>{activeNote.tags.join(' ') || 'No tags yet'}</span>
              <span>Updated {new Date(activeNote.updatedAt).toLocaleDateString()}</span>
            </div>
          </>
        ) : (
          <p className="muted">Select a note or create a new one.</p>
        )}
      </div>
    </div>
  );
};

export default Notes;
