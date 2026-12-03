/**
 * Dot-Dash — one-switch Morse code voice communicator.
 * Entry point: creates decoder, speaker, store, and renders the app.
 */

import './ui/styles.css';
import { MorseDecoder } from './morse/morse-decoder';
import { createSpeaker } from './speech/speaker';
import { createProfileStore } from './storage/profile-store';
import { renderApp } from './ui/app';

// Get the app container
const container = document.getElementById('app');
if (!container) {
  throw new Error('App container not found');
}

// Create the real speaker from window.speechSynthesis
const speaker = createSpeaker();

// Create the real store from window.localStorage
const store = createProfileStore(window.localStorage);

// Load the profile (null means defaults)
const profile = store.loadProfile();

// Create the decoder with the loaded profile
const decoder = new MorseDecoder(profile || undefined);

// Render the app
renderApp(container, decoder, speaker, store);
