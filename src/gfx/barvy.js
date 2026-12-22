// Barvy hráčů pro modely (lineárně).
import * as T from 'three';
import { COLORS } from '../data/factions.js';

export const TEAM_RGB = COLORS.map((c) => new T.Color(c.lak).toArray());
