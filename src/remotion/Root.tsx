import React from 'react';
import { Composition } from 'remotion';
import { ChronoFilm, type ChronoFilmProps } from './ChronoFilm';
import { defaultFilmProps } from './defaultProps';
import { FPS } from '../../shared/types';

const calculateMetadata = ({ props }: { props: ChronoFilmProps }) => {
  const project = props.project;
  const width = project?.width || 1920;
  const height = project?.height || 1080;
  const durationSec = Math.max(0.5, Number(project?.durationSec) || 1);
  return {
    width,
    height,
    fps: FPS,
    durationInFrames: Math.max(1, Math.round(durationSec * FPS)),
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ChronoFilm"
      component={ChronoFilm}
      width={1920}
      height={1080}
      fps={FPS}
      durationInFrames={30}
      defaultProps={defaultFilmProps}
      calculateMetadata={calculateMetadata}
    />
  );
};
