/* eslint-disable @typescript-eslint/no-explicit-any */
/// <reference types="electron-vite/node" />
import { ElectronAPI } from "@electron-toolkit/preload";

declare global {
  interface Window {
    electron: ElectronAPI;
    api: {
      appVersion: () => string;
      [key: string]: any;
    };
    _mtm: any[];
    _paq: any[];
  }
}
