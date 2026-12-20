const { app, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const base = path.resolve(__dirname, '../../..');
const { resourcesPath: source } = require('./runtime-config.json');
const home = path.join(base, 'home');
for (const dir of [home, path.join(base, 'profile'), path.join(base, 'logs')]) fs.mkdirSync(dir, {recursive:true});
app.setPath('home', home);
app.setPath('userData', path.join(base, 'profile'));
app.setPath('logs', path.join(base, 'logs'));
os.homedir = () => home;
const oldUserInfo = os.userInfo;
os.userInfo = (...args) => ({...oldUserInfo(...args),homedir:home});
app.setAppPath(path.join(source, 'app.asar'));
Object.defineProperty(process,'resourcesPath',{value:source,configurable:true});
app.setName('Logseq Property Visibility DB Test');
const realJoin = path.join.bind(path);
const testLaunchers = realJoin(base, 'test-cli-launchers');
fs.mkdirSync(testLaunchers, {recursive:true});
const traceFile = realJoin(base, 'lifecycle-trace.ndjson');
const trace = (event, detail) => fs.appendFileSync(traceFile, JSON.stringify({time:new Date().toISOString(),event,detail})+'\n');
const topDialog = dialog.showMessageBoxSync.bind(dialog);
dialog.showMessageBoxSync = (...args) => {
  const options = args[args.length - 1];
  trace('dialog-open', {message:options?.message, buttons:options?.buttons});
  const choice = topDialog(...args);
  trace('dialog-close', {choice});
  return choice;
};
trace('bootstrap', {pid:process.pid});
path.join = (...parts) => parts.length === 3 && parts[1] === 'Microsoft' && parts[2] === 'WindowsApps'
  ? testLaunchers : realJoin(...parts);
app.on('browser-window-created', (_, win) => {
  win.webContents.on('will-navigate', (_, url) => trace('will-navigate', {url}));
  win.webContents.on('did-start-navigation', (_, url, isInPlace, isMainFrame) => {
    if (isMainFrame) trace('did-start-navigation', {url,isInPlace});
  });
  win.webContents.on('did-fail-load', (_, code, description, url, isMainFrame) => trace('did-fail-load', {code,description,url,isMainFrame}));
  win.on('page-title-updated', event => {
    event.preventDefault();
    win.setTitle('Logseq Property Visibility DB Test');
  });
  win.webContents.once('did-finish-load', () => {
    win.setTitle('Logseq Property Visibility DB Test');
    win.show();
  });
});
// Keep the Windows logseq:// association owned by the installed app.
if (process.platform === 'win32') {
  const registerProtocol = app.setAsDefaultProtocolClient.bind(app);
  app.setAsDefaultProtocolClient = (scheme, ...args) =>
    scheme.toLowerCase() === 'logseq' ? true : registerProtocol(scheme, ...args);
}
const appArchive = path.join(source, 'app.asar');
const fromApp = require('node:module').createRequire(path.join(appArchive, 'package.json'));
const { autoUpdater } = fromApp('electron-updater');
// The isolated executable must not install updates for the regular copy.
autoUpdater.autoInstallOnAppQuit = false;
autoUpdater.checkForUpdates = async () => null;
autoUpdater.checkForUpdatesAndNotify = async () => null;
require(path.join(appArchive, 'electron.js'));
