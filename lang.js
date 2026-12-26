// Language toggle: Indonesian is written in the HTML, English sits next to it.
//   data-en="..."         English text of an element that holds text only
//   data-en-ATTR="..."    English value of the attribute ATTR (alt, aria-label, content, href)
//   <html data-default-lang="en">  language of this page for a visitor who has not chosen one (without it, isAbroad() decides)
// Loaded in <head> without defer, so an English visitor never sees Indonesian flash by.
(function () {
  'use strict';

  var STORAGE_KEY = 'lang';
  var ATTRIBUTES = ['alt', 'aria-label', 'content', 'href'];
  var LANGUAGES = [
    {
      code: 'id',
      name: 'Bahasa Indonesia',
      flag: '<path fill="#fff" d="M0 0h60v40H0z"/><path fill="#ce1126" d="M0 0h60v20H0z"/>'
    },
    {
      code: 'en',
      name: 'English',
      flag: '<path fill="#012169" d="M0 0h60v40H0z"/>' +
        '<path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40"/>' +
        '<path stroke="#c8102e" stroke-width="3" d="M0 0l60 40M60 0L0 40"/>' +
        '<path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/>' +
        '<path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/>'
    }
  ];

  var root = document.documentElement;
  var group;

  function isLanguage(code) {
    return code === 'id' || code === 'en';
  }

  // The page's own default, or null when it sets none. It is never stored, so it does not
  // decide the language of other pages.
  function readDefault() {
    var code = root.getAttribute('data-default-lang');
    return isLanguage(code) ? code : null;
  }

  // Storage can be blocked by the browser; the toggle still works without it.
  function readStored() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function store(code) {
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) { /* not remembered */ }
  }

  // True for a visitor who reads no Indonesian and is not in Indonesia: the developer
  // directories that link here are read worldwide. An English phone in Indonesia keeps
  // Indonesian (time zone), and so do crawlers, which index the page as written.
  function isAbroad() {
    if (/bot|crawl|spider|google/i.test(navigator.userAgent)) return false;
    var codes = navigator.languages || [navigator.language || ''];
    if (Array.prototype.some.call(codes, function (code) { return /^(id|in|ms)\b/i.test(code); })) return false;
    var zone;
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return false; }
    return !!zone && !/^Asia\/(Jakarta|Pontianak|Makassar|Ujung_Pandang|Jayapura)$/.test(zone);
  }

  // Keep the original Indonesian the first time, then switch between the two.
  function swap(el, key, code, read, write) {
    el.indonesian = el.indonesian || {};
    if (!(key in el.indonesian)) el.indonesian[key] = read();
    write(code === 'en' ? el.getAttribute('data-en' + key) : el.indonesian[key]);
  }

  function apply(code) {
    root.lang = code;
    document.querySelectorAll('[data-en]').forEach(function (el) {
      swap(el, '', code,
        function () { return el.textContent; },
        function (value) { el.textContent = value; });
    });
    ATTRIBUTES.forEach(function (name) {
      document.querySelectorAll('[data-en-' + name + ']').forEach(function (el) {
        swap(el, '-' + name, code,
          function () { return el.getAttribute(name); },
          function (value) { el.setAttribute(name, value); });
      });
    });
    group.setAttribute('aria-label', code === 'en' ? 'Choose language' : 'Pilih bahasa');
    group.querySelectorAll('button').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.value === code));
    });
  }

  // The address follows the choice. The page's own default (Indonesian when it sets none)
  // needs no parameter.
  function updateAddress(code) {
    var url = new URL(location.href);
    if (code === (readDefault() || 'id')) url.searchParams.delete('lang');
    else url.searchParams.set('lang', code);
    history.replaceState(history.state, '', url);
  }

  function buildToggle() {
    group = document.createElement('div');
    group.className = 'lang';
    group.setAttribute('role', 'group');
    group.innerHTML = LANGUAGES.map(function (language) {
      return '<button type="button" value="' + language.code + '" lang="' + language.code +
        '" title="' + language.name + '" aria-label="' + language.code.toUpperCase() + ', ' + language.name + '">' +
        '<svg viewBox="0 0 60 40" width="27" height="18" aria-hidden="true">' + language.flag + '</svg>' +
        language.code.toUpperCase() + '</button>';
    }).join('');
    group.addEventListener('click', function (event) {
      var button = event.target.closest('button');
      if (!button) return;
      store(button.value);
      updateAddress(button.value);
      apply(button.value);
    });
    document.querySelector('header .in').prepend(group);
  }

  var requested = new URLSearchParams(location.search).get('lang');
  var stored = readStored();
  var initial = isLanguage(requested) ? requested : isLanguage(stored) ? stored :
    readDefault() || (isAbroad() ? 'en' : 'id');
  if (isLanguage(requested)) store(requested);

  root.lang = initial;
  if (initial === 'en') root.style.visibility = 'hidden';
  document.addEventListener('DOMContentLoaded', function () {
    try {
      buildToggle();
      apply(initial);
    } finally {
      root.style.visibility = '';
    }
  });
})();
