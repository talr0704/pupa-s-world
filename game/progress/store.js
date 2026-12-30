import {createProgressStore, profileOf} from './state.js?v=coins1';
// Preview a genuinely fresh arrival without touching the player's saved game.
const query = new URLSearchParams(location.search);
if(query.get('newPlayer')==='1'){sessionStorage.setItem('popa.preview.active','1');sessionStorage.removeItem('popa.preview.progress.v1');}
if(query.get('resumePlayer')==='1')sessionStorage.removeItem('popa.preview.active');
const newPlayerPreview = sessionStorage.getItem('popa.preview.active')==='1';
const previewStorage = newPlayerPreview ? {
  getItem(key) { return key === 'popaProgressV1' ? sessionStorage.getItem('popa.preview.progress.v1') : null; },
  setItem(key, value) { if (key === 'popaProgressV1') sessionStorage.setItem('popa.preview.progress.v1', value); },
} : undefined;
export const progressStore = createProgressStore(previewStorage ? {storage: previewStorage} : undefined);
export const actionId = prefix => `${prefix}:${globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2)}`;
export const readProfile = () => profileOf(progressStore.read());
