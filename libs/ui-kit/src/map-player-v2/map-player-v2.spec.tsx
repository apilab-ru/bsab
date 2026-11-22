import { render } from '@testing-library/react';

import MapPlayerV2 from './map-player-v2';
import { MapParserService } from './map-parser.service';
import { SceneService } from './scene.service';

// jsdom has no fetch and no WebGL. Mock the services that use them.
jest.mock('./map-parser.service', () => ({
  MapParserService: jest.fn().mockImplementation(() => ({
    fetchData: jest.fn(() => new Promise(() => undefined)),
  })),
}));

jest.mock('./scene.service', () => ({
  SceneService: jest.fn().mockImplementation(() => ({
    setContainer: jest.fn(),
    moveCamera: jest.fn(),
  })),
}));

describe('MapPlayerV2', () => {
  it('loads the map source and attaches the scene to its container', () => {
    const { container } = render(
      <MapPlayerV2 sourceUrl="https://x.io/map.zip" duration={120} />
    );

    const parser = jest.mocked(MapParserService).mock.results[0].value;
    const scene = jest.mocked(SceneService).mock.results[0].value;

    expect(parser.fetchData).toHaveBeenCalledWith('https://x.io/map.zip', 120);
    expect(scene.setContainer).toHaveBeenCalledWith(
      container.firstElementChild?.firstElementChild
    );
    expect(container.querySelector('audio')).not.toBeNull();
  });
});
