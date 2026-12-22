import type { ChronoFilmProps } from './ChronoFilm';
import { emptyAudio, emptyProject } from '../../shared/types';

const base = emptyProject('preview');
base.name = 'ChronoMyst preview';
base.durationSec = 1;
base.scenes = [];

export const defaultFilmProps: ChronoFilmProps = {
  project: base,
  mediaBase: '/media',
};
