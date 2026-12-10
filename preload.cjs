const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('assistantWindow', {
  startDrag: () => ipcRenderer.send('drag-start'),
  endDrag: () => ipcRenderer.send('drag-end'),
  isCollapsed: () => ipcRenderer.invoke('is-collapsed'),
  setCollapsedSize: (size, animate) => ipcRenderer.send('set-collapsed-size', size, animate),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSetting: (name, value) => ipcRenderer.invoke('set-setting', name, value),
  restart: () => ipcRenderer.send('restart'),
  openPopover: (sessionId, cardCenterY) => ipcRenderer.send('popover-open', sessionId, cardCenterY),
  resizePopover: (height) => ipcRenderer.send('popover-resize', height),
  closePopover: () => ipcRenderer.send('popover-close'),
  onPopoverLayout: (listener) => ipcRenderer.on('popover-layout', (_event, layout) => listener(layout)),
  onPopoverClosed: (listener) => ipcRenderer.on('popover-closed', () => listener()),
});
