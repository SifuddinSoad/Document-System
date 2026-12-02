import { useCallback, useEffect, useRef, useState } from 'react';
import { AUTOSAVE_DELAY_MS } from '../constants/config';

// Debounced save. Call `queue(patch)` on every change; patches are merged and
// flushed after `delay` ms of inactivity, on unmount, and before the tab closes.
// status: 'saved' | 'pending' | 'saving' | 'error'
const useAutosave = (saveFn, { delay = AUTOSAVE_DELAY_MS, enabled = true } = {}) => {
  const [status, setStatus] = useState('saved');
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const pending = useRef(null);
  const timer = useRef(null);
  const inFlight = useRef(Promise.resolve());
  const saveRef = useRef(saveFn);
  saveRef.current = saveFn;

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (!pending.current) return inFlight.current;
    const patch = pending.current;
    pending.current = null;
    setStatus('saving');
    inFlight.current = inFlight.current
      .then(() => saveRef.current(patch))
      .then(() => {
        if (!pending.current) setStatus('saved');
        setLastSavedAt(new Date());
      })
      .catch(() => {
        // Put the patch back so the next change or retry includes it.
        pending.current = { ...patch, ...pending.current };
        setStatus('error');
      });
    return inFlight.current;
  }, []);

  const queue = useCallback(
    (patch) => {
      if (!enabled) return;
      pending.current = { ...pending.current, ...patch };
      setStatus('pending');
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [delay, enabled, flush]
  );

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!pending.current) return;
      flush();
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      flush();
    };
  }, [flush]);

  return { status, lastSavedAt, queue, flush };
};

export default useAutosave;
