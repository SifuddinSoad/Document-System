const Y = require('yjs');
const { WebSocketServer } = require('ws');
const { Hocuspocus } = require('@hocuspocus/server');
const tokenService = require('../services/token.service');
const accessService = require('../services/access.service');
const documentRepo = require('../repositories/document.repo');
const versionService = require('../services/version.service');
const logger = require('../utils/logger');
const hub = require('./hub');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Realtime collaboration (Yjs over WebSocket). One Yjs document per Doc System document;
// every tab is its own XmlFragment ("tab-<tabId>") inside it.
const hocuspocus = new Hocuspocus({
  name: 'doc-system',
  quiet: true,
  debounce: 2000, // store at most every 2s while people type
  maxDebounce: 10000,

  // token = JSON { t: JWT, k?: link key }. Same access rules as the REST API.
  async onAuthenticate({ token, documentName, connection }) {
    if (!UUID.test(documentName)) throw new Error('Bad document');
    let parsed;
    try { parsed = JSON.parse(token); } catch { parsed = { t: token }; }
    const claims = tokenService.verify(parsed.t);
    const user = { id: claims.sub, name: claims.name, email: claims.email };
    const found = await documentRepo.findWithShare(documentName, user.id);
    const role = found && accessService.resolveRole(found.document, user.id, found.shareRole, parsed.k);
    if (!role) throw new Error('Not found');
    // Viewers only read. Commenters/suggesters need write access for comment & suggestion marks;
    // the editor UI limits what they can do.
    if (!accessService.hasAtLeast(role, 'commenter')) connection.readOnly = true;
    return { user, role };
  },

  async onLoadDocument({ documentName, document }) {
    const row = await documentRepo.findState(documentName);
    if (row?.ydoc) Y.applyUpdate(document, Buffer.from(row.ydoc, 'base64'));
    return document;
  },

  async onStoreDocument({ documentName, document, context }) {
    const ydoc = Buffer.from(Y.encodeStateAsUpdate(document)).toString('base64');
    await documentRepo.saveState(documentName, ydoc);
    versionService.autoSnapshot(documentName, context?.user?.id, ydoc).catch((err) => logger.error('auto version failed', err));
  },
});

hub.set(hocuspocus);

// Attach to the Express HTTP server: ws://host/collab
exports.attach = (httpServer) => {
  const wss = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', (req, socket, head) => {
    if (!req.url.startsWith('/collab')) return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => hocuspocus.handleConnection(ws, req));
  });
  logger.info('Realtime collaboration on /collab');
};
