'use strict';
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('face2faceDesktop', Object.freeze({
  isDesktop: true,
  platform: process.platform,
  appName: 'Face2Face',
  version: '1.2.0'
}));
