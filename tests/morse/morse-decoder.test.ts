import { describe, it, expect } from 'vitest';
import {
  MorseDecoder,
  type DecoderEvent,
} from '../../src/morse/morse-decoder';
import { defaultProfile } from '../../src/morse/profile';
import { UNKNOWN_PLACEHOLDER } from '../../src/morse/morse-table';
import { keyMorse } from './keying';

describe('morse-decoder', () => {
  describe('basic press-release-tick-flush flow', () => {
    it('a press→release→tick→flush cycle decodes a single dot as "E"', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Dot: press and release within ~240 ms (a dot duration)
      const events1 = decoder.press(100);
      expect(events1).toEqual([]);

      const events2 = decoder.release(240);
      // Should emit {symbol: 'dot'} and learn the dot duration
      expect(events2).toContainEqual(expect.objectContaining({ symbol: 'dot' }));

      // Tick after the letter threshold (480 ms) to commit the letter
      const events3 = decoder.tick(720);
      // Should emit {letter: 'E'} since a single dot decodes to E
      expect(events3).toContainEqual(expect.objectContaining({ letter: 'E' }));

      // Flush (optional in this case since tick already committed)
      const events4 = decoder.flush();
      expect(events4).toEqual([]);

      expect(decoder.getText()).toBe('E');
    });

    it('a word round-trip: dot-dash (A) space dash-dot (N)', () => {
      const decoder = new MorseDecoder(defaultProfile());
      const events: DecoderEvent[] = [];

      // First letter: dot-dash (A)
      events.push(...decoder.press(100));     // press for dot
      events.push(...decoder.release(240));   // release after ~240 ms (dot)
      events.push(...decoder.press(300));     // press for dash
      events.push(...decoder.release(900));   // release after ~720 ms (dash)

      // 500 ms gap: within-letter gap (< 480), so continue the letter
      events.push(...decoder.press(1400));    // next press

      // But actually we want a between-letter gap. Let me restart.
      decoder.flush();

      // Clearer approach: decode "A N" with explicit timing
      const decoder2 = new MorseDecoder(defaultProfile());

      // A = dot-dash, with 240 ms dot and 720 ms dash
      decoder2.press(100);
      decoder2.release(340);    // press duration ~240 ms
      decoder2.press(380);      // next press right after release
      decoder2.release(1100);   // press duration ~720 ms
      decoder2.tick(1600);      // commit letter A

      // Space (500 ms between-letter gap at the threshold)
      decoder2.press(2600);     // 1000 ms gap → word gap
      decoder2.tick(2700);

      // N = dash-dot
      decoder2.press(2700);
      decoder2.release(3420);   // ~720 ms dash
      decoder2.press(3460);     // ~40 ms gap
      decoder2.release(3700);   // ~240 ms dot
      decoder2.tick(4200);

      decoder2.flush();
      expect(decoder2.getText()).toContain('A');
      expect(decoder2.getText()).toContain('N');
    });
  });

  describe('tick commit guards', () => {
    it('tick after a letter already committed is a no-op', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Encode a dot (E)
      decoder.press(100);
      decoder.release(340);     // ~240 ms
      decoder.tick(840);        // commit E

      expect(decoder.getText()).toBe('E');

      // Another tick without any new press
      const events = decoder.tick(1340);
      expect(events).toEqual([]);  // no-op
      expect(decoder.getText()).toBe('E');  // unchanged
    });

    it('empty-letter commit guard: tick with empty current letter is a no-op', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Press-release a dot, let it commit via tick
      decoder.press(100);
      decoder.release(340);  // ~240 ms dot

      // Tick at the letter-threshold time to commit
      const events = decoder.tick(1060);  // 340 + 720 (letter gap)
      expect(events.length).toBeGreaterThan(0);  // should commit the dot as E
      expect(decoder.getText()).toBe('E');

      // Now tick again with no new press and empty currentLetter — should be no-op
      const events2 = decoder.tick(2000);
      expect(events2).toEqual([]);
      expect(decoder.getText()).toBe('E');  // unchanged
    });

    it('no white square after a tick commit', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Press-release a valid sequence (dot = E)
      decoder.press(100);
      decoder.release(340);   // ~240 ms (dot)

      // Tick to commit → should emit {letter: 'E'}, not {letter: '□'}
      const events = decoder.tick(840);
      expect(events).toContainEqual(expect.objectContaining({ letter: 'E' }));
      expect(events).not.toContainEqual(expect.objectContaining({ letter: UNKNOWN_PLACEHOLDER }));
    });

    it('a press after a tick commit never adds a white square', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // First letter (dot = E)
      decoder.press(100);
      decoder.release(340);
      decoder.tick(840);        // commit E
      expect(decoder.getText()).toBe('E');

      // Press again (new letter starts)
      decoder.press(1000);
      decoder.release(1240);    // another dot
      decoder.tick(1740);       // commit as another E
      expect(decoder.getText()).toBe('EE');  // not 'E□E'
    });
  });

  describe('undo', () => {
    it('undoSymbol pops the last dot/dash from a partial letter', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Build a partial letter without committing: press the symbols but don't tick
      decoder.press(100);
      decoder.release(340);     // dot (240 ms)
      decoder.press(580);       // 240 ms gap = within-letter
      decoder.release(1300);    // dash (720 ms)
      decoder.press(1540);      // 240 ms gap = within-letter
      decoder.release(1780);    // dot (240 ms)

      // Current letter is '.-.' (R, partial, not committed yet)
      expect(decoder.getText()).toBe('');

      // Undo the last dot
      const events = decoder.undoSymbol();
      expect(events).toContainEqual(expect.objectContaining({ erase_symbol: true }));

      // Now currentLetter should be '.-' (A)
      // Flushing should decode '.-' as 'A'
      decoder.flush();
      expect(decoder.getText()).toBe('A');
    });

    it('undoSymbol removes the last committed character if currentLetter is empty', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Encode and commit "AS" (.- and ...)
      keyMorse(decoder, '.- ...', 100, 240);
      expect(decoder.getText()).toBe('AS');

      // Now currentLetter is empty, undoSymbol should remove S
      const events = decoder.undoSymbol();
      expect(events).toContainEqual(expect.objectContaining({ erase_symbol: true }));
      expect(decoder.getText()).toBe('A');
    });
  });

  describe('erase prosign (........)', () => {
    it('a single ........ deletes the last letter', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Encode and commit "A" (.- )
      const { endTime } = keyMorse(decoder, '.-', 100, 240);
      expect(decoder.getText()).toBe('A');

      // Now enter the erase prosign (........ = 8 dots) starting with a letter gap
      let time = endTime + 240;
      const eraseEvents: DecoderEvent[] = [];

      // Key 8 dots for erase prosign
      for (let i = 0; i < 8; i++) {
        eraseEvents.push(...decoder.press(time));
        time += 240;  // dot duration
        eraseEvents.push(...decoder.release(time));
        if (i < 7) time += 240;  // within-letter gap
      }

      // Tick to commit the erase prosign
      time += 720;  // letter gap
      eraseEvents.push(...decoder.tick(time));

      // Should have an erase_letter event
      expect(eraseEvents).toContainEqual(expect.objectContaining({ erase_letter: true }));
      expect(decoder.getText()).toBe('');
    });

    it('two consecutive ........ delete the last word', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Encode and commit "A B" (with space via word gap)
      const { endTime } = keyMorse(decoder, '.- / -...', 100, 240);
      expect(decoder.getText()).toBe('A B');

      // First ........ → erase B
      let time = endTime + 240;
      const erase1Events: DecoderEvent[] = [];
      for (let i = 0; i < 8; i++) {
        erase1Events.push(...decoder.press(time));
        time += 240;
        erase1Events.push(...decoder.release(time));
        if (i < 7) time += 240;
      }
      time += 720;
      erase1Events.push(...decoder.tick(time));
      expect(erase1Events).toContainEqual(expect.objectContaining({ erase_letter: true }));
      expect(decoder.getText()).toBe('A ');

      // Second ........ → erase word (removes "A ")
      time += 240;  // letter gap before next prosign
      const erase2Events: DecoderEvent[] = [];
      for (let i = 0; i < 8; i++) {
        erase2Events.push(...decoder.press(time));
        time += 240;
        erase2Events.push(...decoder.release(time));
        if (i < 7) time += 240;
      }
      time += 720;
      erase2Events.push(...decoder.tick(time));
      expect(erase2Events).toContainEqual(expect.objectContaining({ erase_word: true }));
      expect(decoder.getText()).toBe('');
    });

    it('erase prosign with no text does nothing', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Enter erase prosign on empty text
      keyMorse(decoder, '........', 100, 240);

      // Should remain empty
      expect(decoder.getText()).toBe('');
    });

    it('erase prosign after a word-gap pause strips the space then deletes the last letter', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Key "AB" as a single sequence: ".- -..."
      // But we need them as separate letters, so: ".-" (A) then "-..." (B)
      const { endTime: endTimeA } = keyMorse(decoder, '.-', 100, 240);
      expect(decoder.getText()).toBe('A');

      // Key B after a between-letter gap (not word gap)
      let time = endTimeA + 240;  // just after the letter gap
      const { endTime: endTimeB } = keyMorse(decoder, '-...', time, 240);
      expect(decoder.getText()).toBe('AB');

      // Now pause past the word threshold (this doesn't add space yet)
      time = endTimeB + 1680;  // word gap (7× 240 ms)
      
      // Key 8 dots for erase prosign
      for (let i = 0; i < 8; i++) {
        decoder.press(time);
        time += 240;
        decoder.release(time);
        if (i < 7) time += 240;  // within-letter gap
      }

      // Tick to commit the erase prosign
      time += 720;  // letter gap
      decoder.tick(time);

      // Should delete B: result is "A"
      expect(decoder.getText()).toBe('A');
    });
  });

  describe('speak prosign (.-.-)', () => {
    it('a .-.- (speak prosign) emits a speak event', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Encode .-.- (speak prosign)
      const { events } = keyMorse(decoder, '.-.-', 100, 240);

      // Should emit {speak: true}, not a letter
      expect(events).toContainEqual(expect.objectContaining({ speak: true }));

      // Text should not change (speak adds no text)
      expect(decoder.getText()).toBe('');
    });
  });

  describe('stray/invalid inputs', () => {
    it('a stray release (no matching press) is ignored', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Release without press
      const events = decoder.release(100);
      expect(events).toContainEqual(expect.objectContaining({ ignored: true }));

      expect(decoder.getText()).toBe('');
    });

    it('non-monotonic timestamps are tolerated (skipped for learning)', () => {
      const decoder = new MorseDecoder(defaultProfile());

      decoder.press(100);
      decoder.release(340);

      // Non-monotonic: release after the previous release
      const events = decoder.release(200);  // 200 < 340
      expect(events).toContainEqual(expect.objectContaining({ ignored: true }));

      expect(decoder.getText()).toBe('');
    });

    it('zero-length press is ignored as tremor', () => {
      const decoder = new MorseDecoder(defaultProfile());

      decoder.press(100);
      const events = decoder.release(100);  // 0 duration

      expect(events).toContainEqual(expect.objectContaining({ ignored: true }));

      expect(decoder.getText()).toBe('');
    });

    it('arbitrary random timestamps never throw', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // These should not throw
      expect(() => {
        decoder.press(100);
        decoder.release(50);     // negative duration
        decoder.press(-500);     // negative timestamp
        decoder.release(1000);
        decoder.tick(-200);
        decoder.flush();
        decoder.getText();
      }).not.toThrow();
    });
  });

  describe('unknown sequence', () => {
    it('an unknown sequence yields the placeholder (□), never (?)', () => {
      const decoder = new MorseDecoder(defaultProfile());

      // Encode an impossible sequence: 9 dots (8 dots is the erase prosign)
      keyMorse(decoder, '.........', 100, 240);

      const text = decoder.getText();
      expect(text).toContain(UNKNOWN_PLACEHOLDER);
      expect(text).not.toContain('?');
    });
  });

  describe('profile and state', () => {
    it('getProfile returns the learned timing profile', () => {
      const profile = defaultProfile();
      const decoder = new MorseDecoder(profile);

      // Record some presses to learn the timing
      decoder.press(100);
      decoder.release(340);  // ~240 ms dot
      decoder.press(380);
      decoder.release(1100); // ~720 ms dash
      decoder.tick(1600);

      const learned = decoder.getProfile();
      expect(learned.dotAvg).toBeGreaterThan(0);
      expect(learned.dashAvg).toBeGreaterThan(0);
    });
  });
});
