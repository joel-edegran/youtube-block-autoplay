// ==UserScript==
// @name         YouTube - Block Autoplay
// @namespace    local.userscript
// @version      1.3.0
// @description  Block automatic playback on YouTube watch pages until the user initiates play.
// @match        https://www.youtube.com/watch*
// @updateURL    https://raw.githubusercontent.com/joel-edegran/youtube-block-autoplay/main/youtube-block-autoplay.user.js
// @downloadURL  https://raw.githubusercontent.com/joel-edegran/youtube-block-autoplay/main/youtube-block-autoplay.user.js
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const PLAYER_ROOT_SELECTOR = '#movie_player';
    const MANUAL_PLAY_CONTROL_SELECTOR = 'video, .ytp-play-button, .ytp-large-play-button';
    const MANUAL_PLAY_SHORTCUT_KEYS = new Set([' ', 'k', 'K']);
    const NAVIGATION_COMPLETE_EVENT = 'yt-navigate-finish';

    let isUserPlayRequested = false;
    let currentTrackedUrl = window.location.href;

    function resetPlayRequestIfUrlChanged() {
        const activeUrl = window.location.href;

        if (activeUrl === currentTrackedUrl) {
            return;
        }

        currentTrackedUrl = activeUrl;
        isUserPlayRequested = false;
    }

    function isElement(node) {
        return node instanceof Element;
    }

    function isPlayControlTarget(target) {
        if (!isElement(target)) {
            return false;
        }

        return target.closest(MANUAL_PLAY_CONTROL_SELECTOR) !== null;
    }

    function isShortcutInsidePlayer(event) {
        if (!MANUAL_PLAY_SHORTCUT_KEYS.has(event.key)) {
            return false;
        }

        if (!isElement(event.target)) {
            return false;
        }

        return event.target.closest(PLAYER_ROOT_SELECTOR) !== null;
    }

    function handlePointerDown(event) {
        resetPlayRequestIfUrlChanged();

        if (!isPlayControlTarget(event.target)) {
            return;
        }

        isUserPlayRequested = true;
    }

    function handleKeyDown(event) {
        resetPlayRequestIfUrlChanged();

        if (!isShortcutInsidePlayer(event)) {
            return;
        }

        isUserPlayRequested = true;
    }

    function handleVideoPlay(event) {
        resetPlayRequestIfUrlChanged();

        if (isUserPlayRequested) {
            return;
        }

        const videoElement = event.target;

        if (!(videoElement instanceof HTMLVideoElement)) {
            return;
        }

        videoElement.pause();
    }

    function handleNavigationFinish() {
        currentTrackedUrl = window.location.href;
        isUserPlayRequested = false;
    }

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('play', handleVideoPlay, true);
    window.addEventListener(NAVIGATION_COMPLETE_EVENT, handleNavigationFinish);
})();