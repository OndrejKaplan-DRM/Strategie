// Jediné, co hra o obalu ví: umí ji ukončit.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('obal', { konec: () => ipcRenderer.send('konec') });
