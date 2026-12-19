// Keeps the toolbar icon in the chosen theme's color. Chrome resets it on every restart.
importScripts("core/themes.js");
const { themes } = Stash;

const paintIcon = (name) => chrome.action.setIcon({ path: { 16: `/icons/${name}-16.png`, 32: `/icons/${name}-32.png` } });
const paintCurrent = async () => paintIcon(await themes.current());

chrome.runtime.onStartup.addListener(paintCurrent);
chrome.runtime.onInstalled.addListener(paintCurrent);
themes.onChange(paintIcon);
