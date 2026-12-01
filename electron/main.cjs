const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const { readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { fileURLToPath } = require('node:url');

let mainWindow = null;
const isDevelopment = Boolean(process.env.ELECTRON_RENDERER_URL);

function sendAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('ovro-action', action);
}

function createApplicationMenu() {
  const template = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New note', accelerator: 'CmdOrCtrl+N', click: () => sendAction('new-note') },
        { label: 'Copy all text', accelerator: 'CmdOrCtrl+Enter', click: () => sendAction('copy-text') },
        { label: 'Save text as…', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendAction('save-text') },
        { type: 'separator' },
        process.platform === 'darwin' ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ],
    },
    {
      label: 'Keyboard',
      submenu: [
        { label: 'Switch Bangla / English', accelerator: 'CmdOrCtrl+M', click: () => sendAction('toggle-language') },
        { label: 'Word library', accelerator: 'CmdOrCtrl+D', click: () => sendAction('open-dictionary') },
        { label: 'Phonetic guide', accelerator: 'CmdOrCtrl+G', click: () => sendAction('open-guide') },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
        { type: 'separator' }, { role: 'togglefullscreen' },
        ...(isDevelopment ? [{ role: 'toggleDevTools' }] : []),
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, ...(process.platform === 'darwin' ? [{ role: 'front' }] : [{ role: 'close' }])],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 960,
    minWidth: 980,
    minHeight: 700,
    show: false,
    title: 'Ovro — Bangla typing, made simple',
    backgroundColor: '#f6f7fb',
    icon: path.join(__dirname, '..', isDevelopment ? 'public' : 'dist', 'icons', 'icon-512.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('context-menu', (_event, parameters) => {
    if (!parameters.isEditable && parameters.selectionText.length === 0) return;
    Menu.buildFromTemplate([
      { role: 'undo', enabled: parameters.editFlags.canUndo },
      { role: 'redo', enabled: parameters.editFlags.canRedo },
      { type: 'separator' },
      { role: 'cut', enabled: parameters.editFlags.canCut },
      { role: 'copy', enabled: parameters.editFlags.canCopy },
      { role: 'paste', enabled: parameters.editFlags.canPaste },
      { role: 'selectAll' },
    ]).popup({ window: mainWindow });
  });

  if (isDevelopment) mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  else mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

function safeFileName(title) {
  const cleaned = String(title || 'ovro-note')
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .trim()
    .slice(0, 70);
  return `${cleaned || 'ovro-note'}.txt`;
}

ipcMain.handle('ovro:save-text', async (_event, text, title) => {
  if (!mainWindow) return { canceled: true };
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save your Bangla note',
    defaultPath: path.join(app.getPath('documents'), safeFileName(title)),
    filters: [{ name: 'Unicode text', extensions: ['txt'] }],
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  await writeFile(result.filePath, `\uFEFF${String(text)}`, 'utf8');
  return { canceled: false, path: result.filePath };
});

ipcMain.handle('ovro:read-asset', async (_event, assetUrl) => {
  const appPath = app.getAppPath();
  const allowedRoots = [path.join(appPath, 'dist', 'assets'), path.join(appPath, 'src', 'assets')];
  let requestedPath;

  if (assetUrl.startsWith('file:')) requestedPath = fileURLToPath(assetUrl);
  else if (assetUrl.startsWith('/src/assets/')) requestedPath = path.join(appPath, assetUrl);
  else throw new Error('Unsupported asset URL');

  const isAllowed = allowedRoots.some((root) => {
    const relative = path.relative(root, requestedPath);
    return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
  });
  if (!isAllowed) throw new Error('Asset path is outside the Ovro asset directory');
  const bytes = await readFile(requestedPath);
  return new Uint8Array(bytes);
});

const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) app.quit();
else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.whenReady().then(() => {
    createApplicationMenu();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
