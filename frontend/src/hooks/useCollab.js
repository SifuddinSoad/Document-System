import { useEffect, useMemo, useRef, useState } from 'react';
import * as Y from 'yjs';
import { HocuspocusProvider } from '@hocuspocus/provider';
import { COLLAB_URL } from '../constants/config';
import { tokenStorage } from '../utils/storage';

const COLORS = ['#e8710a', '#188038', '#a142f4', '#d93025', '#1a73e8', '#e52592', '#12b5cb', '#f9ab00'];
export const colorFor = (id = '') => COLORS[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];

// One realtime connection per open document. All tabs share it (one Y.XmlFragment per tab).
// onMessage receives stateless server notices ({ type: 'tabs' | 'comments' | 'versions' | 'access' }).
// role: reconnect when it changes, so the server re-checks access (e.g. editor → viewer becomes read-only).
const useCollab = (docId, { user, linkKey, role, enabled = true, onMessage } = {}) => {
  const [status, setStatus] = useState('connecting'); // connecting | connected | disconnected
  const [synced, setSynced] = useState(false);
  const [peers, setPeers] = useState([]);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const [conn, setConn] = useState({});
  const { ydoc, provider } = conn;

  // Created in an effect (not useMemo) so StrictMode's mount/unmount/mount gets a fresh connection.
  useEffect(() => {
    if (!docId || !enabled) return undefined;
    const doc = new Y.Doc();
    const p = new HocuspocusProvider({
      url: COLLAB_URL,
      name: docId,
      document: doc,
      token: JSON.stringify({ t: tokenStorage.get(), ...(linkKey && { k: linkKey }) }),
    });
    const onStatus = ({ status: s }) => setStatus(s);
    const onSynced = ({ state }) => setSynced(state !== false);
    const onStateless = ({ payload }) => {
      try { onMessageRef.current?.(JSON.parse(payload)); } catch { /* ignore */ }
    };
    const onAwareness = ({ states }) => {
      const mine = p.awareness.clientID;
      setPeers(states.filter((s) => s.clientId !== mine && s.user).map((s) => ({ clientId: s.clientId, ...s.user, tabId: s.tabId })));
    };
    p.on('status', onStatus);
    p.on('synced', onSynced);
    p.on('stateless', onStateless);
    p.on('awarenessChange', onAwareness);
    setConn({ ydoc: doc, provider: p });
    return () => {
      p.destroy();
      doc.destroy();
      setSynced(false);
      setPeers([]);
      setConn({});
    };
  }, [docId, linkKey, role, enabled]);

  // Who am I + which tab I'm on, for other people's presence lists.
  const me = useMemo(() => (user ? { id: user.id, name: user.name, color: colorFor(user.id) } : null), [user]);

  return { ydoc, provider, status, synced, peers, me };
};

export default useCollab;
