/**
 * Public surface of the Morse decoder module.
 * Re-exports pure decoder, timing profile, Morse table, and event types.
 */

export { MorseDecoder, type DecoderEvent } from './morse-decoder';

export type { TimingProfile } from './profile';
export { defaultProfile, serializeProfile, deserializeProfile } from './profile';

export {
  ERASE_PROSIGN,
  SPEAK_PROSIGN,
  UNKNOWN_PLACEHOLDER,
  decodeSequence,
  encodeChar,
  type Symbol,
} from './morse-table';

export type { AdaptiveTiming } from './adaptive-timing';
export {
  createAdaptiveTiming,
  getDotDashThreshold,
  getLetterGapThreshold,
  getWordGapThreshold,
  getMinPressDuration,
  recordDot,
  recordDash,
  recordWithinLetterGap,
  recordBetweenLetterGap,
  classifyPress,
} from './adaptive-timing';
