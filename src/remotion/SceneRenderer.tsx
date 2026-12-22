import React from 'react';
import type { TemplateProps } from './sceneTypes';
import { CharacterScene, MapScene, NarrativeScene, TitleScene } from './ScenesVisual';
import { EvidenceScene, FinaleScene, QuoteScene, TimelineScene } from './ScenesInfo';

export const SceneRenderer: React.FC<TemplateProps> = (props) => {
  switch (props.scene.template) {
    case 'title':
      return <TitleScene {...props} />;
    case 'map':
      return <MapScene {...props} />;
    case 'character':
      return <CharacterScene {...props} />;
    case 'evidence':
      return <EvidenceScene {...props} />;
    case 'quote':
      return <QuoteScene {...props} />;
    case 'timeline':
      return <TimelineScene {...props} />;
    case 'finale':
      return <FinaleScene {...props} />;
    case 'narrative':
    default:
      return <NarrativeScene {...props} />;
  }
}
