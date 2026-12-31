// The main component. It holds the data and decides which page to show.
import { useEffect, useMemo, useState } from 'react';
import { YEAR } from './config.js';
import { calculateYear } from './calculations.js';
import { money } from './format.js';
import { loadData, saveData } from './storage.js';
import MonthPage from './MonthPage.jsx';
import YearPage from './YearPage.jsx';
import MonthPicker from './MonthPicker.jsx';
import Backup from './Backup.jsx';
import AddPurchase from './AddPurchase.jsx';

// The month to open on: today's month, or January if it is not 2027 yet.
function getStartMonth() {
  const today = new Date();
  if (today.getFullYear() < YEAR) return 0;
  if (today.getFullYear() > YEAR) return 11;
  return today.getMonth();
}

export default function App() {
  const [data, setData] = useState(loadData);        // everything you typed
  const [page, setPage] = useState('month');         // 'month' or 'year'
  const [month, setMonth] = useState(getStartMonth); // 0 = January
  const [popup, setPopup] = useState('purchase');    // 'purchase', 'months', 'backup' or null
  const [purchaseMonth, setPurchaseMonth] = useState(getStartMonth); // where a purchase is added
  const [offlineReady, setOfflineReady] = useState(false);
  const [undo, setUndo] = useState(null);            // { message, oldData }
  const [saveFailed, setSaveFailed] = useState(false);
  const [balanceNotice, setBalanceNotice] = useState(null);

  // Work out every total again whenever the data changes.
  const year = useMemo(() => calculateYear(data), [data]);

  // Save automatically after every change.
  useEffect(() => { setSaveFailed(!saveData(data)); }, [data]);

  // Hide the "Undo" message after 8 seconds.
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 8000);
    return () => clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    if (!balanceNotice) return;
    const timer = setTimeout(() => setBalanceNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [balanceNotice]);

  // Ask for a purchase again when you come back to the app after 5 minutes or more.
  useEffect(() => {
    let leftAt = Date.now();
    const onChange = () => {
      if (document.hidden) { leftAt = Date.now(); return; }
      const wasAway = Date.now() - leftAt > 5 * 60 * 1000;
      if (wasAway && !document.querySelector('dialog[open]')) askForPurchase(getStartMonth());
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  // Find out when the app has been saved on this device for offline use.
  useEffect(() => { navigator.serviceWorker?.ready.then(() => setOfflineReady(true)).catch(() => {}); }, []);

  // Make the phone's Back button move between pages.
  useEffect(() => {
    window.history.replaceState({ page, month }, '');
    const onBack = (event) => {
      if (!event.state) return;
      setPopup(null);
      setPage(event.state.page);
      setMonth(event.state.month);
    };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  // HOW TO CHANGE DATA: call update() with a function that edits a copy.
  //   update((d) => { d.opening = 500; });
  // Add a message to also offer an Undo button.
  function update(edit, message) {
    const copy = structuredClone(data);
    edit(copy);
    setData(copy);
    setUndo(message ? { message, oldData: data } : null);
  }

  function askForPurchase(forMonth) {
    setPurchaseMonth(forMonth);
    setPopup('purchase');
  }

  function goTo(newPage, newMonth = month) {
    window.history.pushState({ page: newPage, month: newMonth }, '');
    setPage(newPage);
    setMonth(newMonth);
    setPopup(null);
    window.scrollTo(0, 0);
  }

  return (
    <>
      <header className="header">
        <button className="logo" onClick={() => goTo('month', getStartMonth())}>Budget {YEAR}</button>
        <nav>
          <button onClick={() => setPopup('months')}>Calendar</button>
          <button onClick={() => goTo('year')} aria-current={page === 'year' ? 'page' : undefined}>{YEAR} at a Glance</button>
          <button onClick={() => setPopup('backup')}>Backup</button>
        </nav>
      </header>

      <main>
        {saveFailed && <p className="warning" role="alert">This browser is not saving your numbers. Try a normal window instead of a private one.</p>}

        {page === 'month'
          ? <MonthPage key={month} data={data} month={month} totals={year[month]} update={update} goTo={goTo} onAddPurchase={() => askForPurchase(month)} />
          : <YearPage data={data} year={year} goTo={goTo} />}

        {offlineReady && <p className="note offline">Saved on this device. Works without internet.</p>}
      </main>

      {popup === 'purchase' && (
        <AddPurchase
          data={data}
          month={purchaseMonth}
          balance={year[purchaseMonth].bank}
          update={update}
          onClose={() => setPopup(null)}
          onAdded={(balance) => setBalanceNotice({ balance, key: Date.now() })}
        />
      )}
      {popup === 'months' && <MonthPicker month={month} onPick={(m) => goTo('month', m)} onClose={() => setPopup(null)} />}
      {popup === 'backup' && <Backup data={data} update={update} onClose={() => setPopup(null)} />}

      {undo && (
        <div className="undo" role="status">
          {undo.message}
          <button className="link" onClick={() => { setData(undo.oldData); setUndo(null); }}>Undo</button>
        </div>
      )}
      {balanceNotice && (
        <div key={balanceNotice.key} className="balance-flash" role="status">
          <span>Account balance</span>
          <strong>{money(balanceNotice.balance)}</strong>
        </div>
      )}
    </>
  );
}
