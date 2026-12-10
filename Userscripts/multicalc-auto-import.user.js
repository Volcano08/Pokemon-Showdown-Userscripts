// ==UserScript==
// @name         VGC Multi Calc Auto-Import
// @namespace    showdown-qol-suite
// @version      1.0
// @description  Auto-imports your team from Showdown Teambuilder into VGC Multi Calc
// @author       Volcano08
// @match        https://vgcmulticalc.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

// Companion to the Showdown QoL Suite's "Multi Calc+Copy" button, the same
// way ncp-calc-auto-import.user.js pairs with "NCP Calc+Copy". Only does
// anything when the suite opens Multi Calc with a #qol2= payload.
//
// The suite opens https://vgcmulticalc.com/team-vs-many#qol2=<payload>, where
// <payload> is URI-encoded JSON:
//   team       - Showdown export text of the whole team, clicked Pokemon first
//   teamName   - the Showdown team's name
//   species    - the Pokemon the button was clicked on
//   useSpsMode - true for Champions formats, where Showdown's "EVs" line
//                already holds stat points (max 32 each, 66 total)
//   format     - the team's format id
//
// Multi Calc already has its own way to receive a team in a new tab (the
// "open in new tab" on its Paste page): the team is saved in localStorage as
// "pasteHandoff:<id>" and the tab opens /team-vs-many?import=<id>. That route's
// guard takes the handoff (removes the key), reads the paste with Multi Calc's
// own importer and adds it as a team, making the first Pokemon the active
// one. This script does the same thing, so the import goes through Multi
// Calc's own code instead of driving its page.
//
// It runs at document-start so it can change the address to ?import=<id>
// before Multi Calc's app starts and reads it. If the app somehow started
// first and never takes the handoff, the page is reloaded once with that
// address (the pending import is kept in sessionStorage across that reload).
//
// Multi Calc's guard fails silently when it can't read a paste, so the result
// is checked here instead: success shows up as one more saved team with this
// name and size in Multi Calc's localStorage "userData" (or its own "Team
// imported from PokePaste" snackbar); a handoff that was taken without either
// is reported as a failed import.

(function () {
	'use strict';

	var LOG = '[Multi Calc Auto-Import]';
	var HANDOFF_PREFIX = 'pasteHandoff:';   // Multi Calc's own key prefix
	var PENDING_KEY = 'qol2-mc-pending';    // sessionStorage - survives the one fallback reload
	var NOTE_ID = 'qol2-mc-note';
	var IMPORT_PATH = '/team-vs-many';
	var MAX_NAME_LENGTH = 100;   // Multi Calc rejects a handoff whose team name is longer
	var MAX_MEMBERS = 6;         // ...or that has more than 6 Pokemon
	var POLL_MS = 250;
	var TAKE_TIMEOUT_MS = 12000;   // the guard normally takes the handoff within a second or two of load
	var RESULT_TIMEOUT_MS = 8000;  // after it's taken, how long to wait for the team to show up
	var GIVE_UP_MS = 50000;        // Multi Calc ignores handoffs older than 60s

	function now() { return Date.now(); }

	// ─── Notice (same look as the NCP companion's) ───
	function showNotification(msg, type) {
		if (!document.body) {
			document.addEventListener('DOMContentLoaded', function () { showNotification(msg, type); });
			return;
		}
		var existing = document.getElementById(NOTE_ID);
		if (existing) existing.parentNode.removeChild(existing);
		var colors = {
			success: { bg: '#1a4a1a', border: '#3a8a3a', text: '#aaffaa' },
			info:    { bg: '#1a2a4a', border: '#3a5a8a', text: '#aaccff' },
			error:   { bg: '#4a1a1a', border: '#8a3a3a', text: '#ffaaaa' },
		};
		var c = colors[type] || colors.info;
		var el = document.createElement('div');
		el.id = NOTE_ID;
		el.style.cssText = 'position:fixed;top:12px;right:12px;z-index:99999;padding:10px 16px;border-radius:6px;border:1px solid ' + c.border + ';background:' + c.bg + ';color:' + c.text + ';font-size:13px;max-width:380px;box-shadow:0 2px 8px rgba(0,0,0,.6);cursor:pointer;line-height:1.4;font-family:sans-serif;';
		el.textContent = msg;
		el.addEventListener('click', function () { if (el.parentNode) el.parentNode.removeChild(el); });
		document.body.appendChild(el);
		// Errors stay up longer - they're the ones worth reading.
		setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, type === 'error' ? 15000 : 6000);
	}

	// ─── Payload from the suite ───
	function readHashPayload() {
		var hash = window.location.hash || '';
		var at = hash.indexOf('qol2=');
		if (at === -1) return null;
		try {
			return JSON.parse(decodeURIComponent(hash.slice(at + 5)));
		} catch (e) {
			console.error(LOG, 'Could not read the #qol2= data:', e);
			return { _bad: true };
		}
	}

	// Counts Pokemon the same way Multi Calc's Showdown text parser does: a
	// Pokemon starts at the first line after a blank or "---" separator line,
	// and a second "=== team ===" header ends the paste.
	function countPokemon(text) {
		var count = 0, inSet = false, started = false;
		var lines = String(text).split(/\r\n|\r|\n/);
		for (var i = 0; i < lines.length; i++) {
			var line = lines[i].replace(/\t/g, ' ').trim();
			if (/^===\s*(?:\[[^\]]*\])?\s*(.*?)\s*===$/.test(line)) {
				if (started) break;
				started = true;
				continue;
			}
			if (line === '' || /^[- ]+$/.test(line)) { inSet = false; continue; }
			if (!inSet) { count++; inSet = true; started = true; }
		}
		return count;
	}

	// Saved teams in Multi Calc's own storage that match this import's name
	// and size. Comparing the count before and after tells whether the import
	// added a team, without depending on how Multi Calc spells species/forms.
	function countMatchingTeams(name, size) {
		try {
			var data = JSON.parse(localStorage.getItem('userData') || 'null');
			var teams = data && data.champions && data.champions.teams;
			if (!Array.isArray(teams)) return 0;
			var n = 0;
			for (var i = 0; i < teams.length; i++) {
				var t = teams[i];
				if (t && t.name === name && Array.isArray(t.teamMembers) && t.teamMembers.length === size) n++;
			}
			return n;
		} catch (e) {
			return 0;
		}
	}

	function snackbarSaysImported() {
		var bars = document.querySelectorAll('.mat-mdc-snack-bar-container, .mdc-snackbar, simple-snack-bar, [matsnackbarlabel]');
		for (var i = 0; i < bars.length; i++) {
			if ((bars[i].textContent || '').indexOf('Team imported') !== -1) return true;
		}
		return false;
	}

	function savePending(p) {
		try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(p)); } catch (e) {}
	}
	function loadPending() {
		try { return JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null'); } catch (e) { return null; }
	}
	function clearPending() {
		try { sessionStorage.removeItem(PENDING_KEY); } catch (e) {}
	}

	function writeHandoff(p) {
		localStorage.setItem(HANDOFF_PREFIX + p.id, JSON.stringify({ team: p.team, asOpponents: false, savedAt: now() }));
	}

	function importUrl(id) {
		return IMPORT_PATH + '?import=' + encodeURIComponent(id);
	}

	// ─── Start an import from the suite's payload ───
	function startImport(data) {
		// Drop the #qol2= data from the address first, whatever happens next,
		// so a reload or bookmark never re-imports it.
		var cleanUrl = window.location.pathname + window.location.search;

		if (!data || data._bad) {
			history.replaceState(history.state, '', cleanUrl);
			showNotification('Couldn\'t read the team sent from Showdown. Try the button again.', 'error');
			return null;
		}

		// "set" is the NCP payload's field - accepted too, so an older suite
		// build sending a single set still works.
		var text = String(data.team || data.set || '').trim();
		var size = countPokemon(text);
		if (!text || size === 0) {
			history.replaceState(history.state, '', cleanUrl);
			showNotification('Nothing to import: the Showdown team has no Pokémon.', 'error');
			return null;
		}
		if (size > MAX_MEMBERS) {
			history.replaceState(history.state, '', cleanUrl);
			showNotification('Multi Calc takes at most ' + MAX_MEMBERS + ' Pokémon per team; this one has ' + size + '.', 'error');
			return null;
		}

		var name = String(data.teamName || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH).trim() || 'Showdown Team';
		var useSpsMode = typeof data.useSpsMode === 'boolean' ? data.useSpsMode : /champions/i.test(String(data.format || ''));

		var p = {
			id: now().toString(36) + Math.random().toString(36).slice(2, 10),
			team: { kind: 'team', version: 1, name: name, useSpsMode: useSpsMode, showdown: text },
			name: name,
			size: size,
			species: String(data.species || ''),
			before: countMatchingTeams(name, size),
			started: now(),
			reloaded: false
		};

		writeHandoff(p);
		savePending(p);
		// Before the app boots, so its router starts on ?import=<id> - the
		// same address Multi Calc's own "open in new tab" uses.
		history.replaceState(history.state, '', importUrl(p.id));
		console.log(LOG, 'Handing "' + name + '" (' + size + ' Pokémon, ' + (useSpsMode ? 'stat points' : 'EVs') + ') to Multi Calc.');
		return p;
	}

	// ─── Watch for the result ───
	function watch(p) {
		var takenAt = 0;
		var timer = setInterval(tick, POLL_MS);

		function finish(msg, type) {
			clearInterval(timer);
			clearPending();
			try { localStorage.removeItem(HANDOFF_PREFIX + p.id); } catch (e) {}
			showNotification(msg, type);
		}

		function tick() {
			var waiting = localStorage.getItem(HANDOFF_PREFIX + p.id) !== null;

			if (waiting) {
				if (now() - p.started > GIVE_UP_MS) {
					finish('VGC Multi Calc didn\'t pick up the team. Try the button again; if it keeps happening, Multi Calc may have changed how it imports teams.', 'error');
					return;
				}
				// Not taken yet. Give the app time to load, then reload once
				// with ?import=<id> in the address in case it started before
				// this script could set it.
				if (document.readyState === 'complete' && now() - p.started > TAKE_TIMEOUT_MS && !p.reloaded) {
					clearInterval(timer);
					p.reloaded = true;
					savePending(p);
					writeHandoff(p);   // fresh savedAt for the reload
					console.log(LOG, 'Multi Calc hasn\'t taken the team yet; reloading once with the import address.');
					window.location.replace(importUrl(p.id));
				}
				return;
			}

			// Taken by Multi Calc's import guard - now see whether it worked.
			if (!takenAt) takenAt = now();
			if (countMatchingTeams(p.name, p.size) > p.before || snackbarSaysImported()) {
				var picked = p.species ? ', with ' + p.species + ' selected' : '';
				finish('✓ Imported "' + p.name + '" (' + p.size + ' Pokémon' + picked + ') into VGC Multi Calc!', 'success');
				return;
			}
			if (now() - takenAt > RESULT_TIMEOUT_MS) {
				finish('VGC Multi Calc couldn\'t import "' + p.name + '". It skips the whole team if any Pokémon, move, item or ability isn\'t in its data, or if a Pokémon\'s stat points go over 32 in a stat or 66 in total.', 'error');
			}
		}

		tick();
	}

	var pending = null;
	var data = readHashPayload();
	if (data) {
		pending = startImport(data);
	} else {
		// Coming back from the one fallback reload. Anything else in
		// sessionStorage is stale (e.g. the tab was reloaded much later).
		pending = loadPending();
		if (pending && (!pending.id || now() - pending.started > GIVE_UP_MS + 10000)) {
			clearPending();
			pending = null;
		}
	}
	if (pending) watch(pending);

	console.log('[Multi Calc Auto-Import] v1.0 loaded.');
})();
