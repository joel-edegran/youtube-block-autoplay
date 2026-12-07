// ==UserScript==
// @name         YouTube - Block Autoplay
// @namespace    local.userscript
// @version      1.4.0
// @description  Block automatic playback across YouTube until the user initiates play.
// @match        https://www.youtube.com/*
// @updateURL    https://raw.githubusercontent.com/joel-edegran/youtube-block-autoplay/main/youtube-block-autoplay.user.js
// @downloadURL  https://raw.githubusercontent.com/joel-edegran/youtube-block-autoplay/main/youtube-block-autoplay.user.js
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const PLAYER_CONTEXT_SELECTOR = [
        '#movie_player',
        'ytd-player',
        'ytd-miniplayer',
        'ytd-video-preview',
        '.html5-video-player',
    ].join(', ');
    const MANUAL_PLAY_CONTROL_SELECTOR = [
        'video',
        '.ytp-play-button',
        '.ytp-large-play-button',
        '.ytp-miniplayer-play-button-container button',
    ].join(', ');
    const MANUAL_PLAY_SHORTCUT_KEYS = new Set([' ', 'k', 'K']);
    const NAVIGATION_COMPLETE_EVENT = 'yt-navigate-finish';

    const hasManualPlayIntentByVideo = new WeakMap();
    let currentTrackedUrl = window.location.href;

    function syncTrackedUrl() {
        const activeUrl = window.location.href;

        if (activeUrl === currentTrackedUrl) {
            return;
        }

        currentTrackedUrl = activeUrl;
    }

    function isElementNode(node) {
        return node instanceof Element;
    }

    function isHtmlVideoElement(node) {
        return node instanceof HTMLVideoElement;
    }

    function isManualPlayControl(target) {
        if (!isElementNode(target)) {
            return false;
        }

        return target.closest(MANUAL_PLAY_CONTROL_SELECTOR) !== null;
    }

    function isManualPlayShortcut(event) {
        if (!MANUAL_PLAY_SHORTCUT_KEYS.has(event.key)) {
            return false;
        }

        if (!isElementNode(event.target)) {
            return false;
        }

        return event.target.closest(PLAYER_CONTEXT_SELECTOR) !== null;
    }

    function resolveTargetVideos(originNode) {
        if (isHtmlVideoElement(originNode)) {
            return [originNode];
        }

        if (!isElementNode(originNode)) {
            return [];
        }

        const playerContainer = originNode.closest(PLAYER_CONTEXT_SELECTOR);

        if (playerContainer !== null) {
            return Array.from(playerContainer.querySelectorAll('video'));
        }

        return Array.from(document.querySelectorAll('video'));
    }

    function grantManualPlayIntent(originNode) {
        const targetVideos = resolveTargetVideos(originNode);

        for (const videoElement of targetVideos) {
            hasManualPlayIntentByVideo.set(videoElement, true);
        }
    }

    function handlePointerDown(event) {
        syncTrackedUrl();

        if (!isManualPlayControl(event.target)) {
            return;
        }

        grantManualPlayIntent(event.target);
    }

    function handleKeyDown(event) {
        syncTrackedUrl();

        if (!isManualPlayShortcut(event)) {
            return;
        }

        grantManualPlayIntent(event.target);
    }

    function handleVideoPlay(event) {
        syncTrackedUrl();

        const videoElement = event.target;

        if (!isHtmlVideoElement(videoElement)) {
            return;
        }

        const isPlayAllowed = hasManualPlayIntentByVideo.get(videoElement) === true;

        if (isPlayAllowed) {
            return;
        }

        videoElement.pause();
    }

    function handleVideoLoadStart(event) {
        const videoElement = event.target;

        if (!isHtmlVideoElement(videoElement)) {
            return;
        }

        hasManualPlayIntentByVideo.set(videoElement, false);
    }

    function handleNavigationFinish() {
        currentTrackedUrl = window.location.href;
    }

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('play', handleVideoPlay, true);
    document.addEventListener('loadstart', handleVideoLoadStart, true);
    window.addEventListener(NAVIGATION_COMPLETE_EVENT, handleNavigationFinish);
})();