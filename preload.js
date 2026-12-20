const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("jarvis", {
  notify: (title, body) => ipcRenderer.invoke("jarvis:notify", title, body)
});
