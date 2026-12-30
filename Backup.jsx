// The Backup popup: export, import, or clear everything.
import { useState } from 'react';
import { checkData, createEmptyData } from './calculations.js';
import { downloadBackup } from './storage.js';
import Popup from './Popup.jsx';

export default function Backup({ data, update, onClose }) {
  const [message, setMessage] = useState('');
  // Import and clear both ask first: { question, newData, done }
  const [ask, setAsk] = useState(null);

  async function exportFile() {
    const day = new Date().toLocaleDateString('en-CA'); // looks like 2027-01-31
    const copy = { ...data, lastBackup: day };
    if (!(await downloadBackup(copy, day))) return;
    update((d) => { d.lastBackup = day; });
    setMessage('Backup exported. Keep the file somewhere safe, like Google Drive.');
  }

  async function importFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      const newData = checkData(JSON.parse(await file.text()));
      setMessage('');
      setAsk({ question: `Replace everything here with ${file.name}?`, newData, done: 'Backup imported.' });
    } catch {
      setMessage('That file is not a backup from this site. Nothing was changed.');
    }
  }

  if (ask) {
    return (
      <Popup title="Are you sure?" onClose={onClose}>
        <p>{ask.question}</p>
        <div className="buttons">
          <button className="button" onClick={() => setAsk(null)}>Cancel</button>
          <button className="button main" onClick={() => { update((d) => { Object.assign(d, ask.newData); }, ask.done); onClose(); }}>Yes, replace</button>
        </div>
      </Popup>
    );
  }

  return (
    <Popup title="Backup" onClose={onClose}>
      <p>Your numbers are saved in this browser only. Export a file once a month to keep them safe.</p>
      <p className="note">{data.lastBackup ? `Last backup: ${data.lastBackup}` : 'No backup yet.'}</p>
      <div className="buttons">
        <button className="button main" onClick={exportFile}>Export backup</button>
        <label className="button">Import backup<input type="file" accept=".json,application/json" onChange={importFile} /></label>
      </div>
      {message && <p role="status">{message}</p>}
      <button className="link red" onClick={() => setAsk({ question: 'Clear every number and goal, and start again?', newData: createEmptyData(), done: 'Everything cleared.' })}>Clear everything</button>
    </Popup>
  );
}
