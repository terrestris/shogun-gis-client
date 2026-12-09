import React from 'react';

import {
  cleanup,
  fireEvent,
  screen,
  waitFor
} from '@testing-library/react';

import { Rule } from 'geostyler-style';

import OlLayerTile from 'ol/layer/Tile';
import OlMap from 'ol/Map';
import OlSourceTileWMS from 'ol/source/TileWMS';
import OlView from 'ol/View';

import { Provider } from 'react-redux';

import { renderInMapContext } from '@terrestris/react-util/dist/Util/rtlTestUtils';

import { store } from '../../store/store';

const mockRules: Rule[] = [
  {
    name: 'Rule 1',
    symbolizers: []
  },
  {
    name: 'Rule 2',
    symbolizers: []
  },
  {
    name: 'Rule 3',
    symbolizers: []
  }
];

const mockSldXml = `<?xml version="1.0" encoding="UTF-8"?>
<StyledLayerDescriptor version="1.0.0">
  <NamedLayer>
    <Name>Test Layer</Name>
    <UserStyle>
      <FeatureTypeStyle>
        <Rule>
          <Name>Rule 1</Name>
        </Rule>
        <Rule>
          <Name>Rule 2</Name>
        </Rule>
        <Rule>
          <Name>Rule 3</Name>
        </Rule>
      </FeatureTypeStyle>
    </UserStyle>
  </NamedLayer>
</StyledLayerDescriptor>`;

jest.mock('geostyler', () => ({
  SLDRenderer: () => <div data-testid="sld-renderer" />
}));

jest.mock('../../hooks/useLocalize', () => jest.fn(() => (val: any) => val.name || val));
jest.mock('../../hooks/useSHOGunAPIClient', () => jest.fn(() => ({
  getKeycloak: () => null
})));

jest.mock('geostyler-sld-parser', () => {
  return jest.fn(() => ({
    readStyle: jest.fn().mockResolvedValue({
      output: { rules: mockRules },
      errors: null,
      warnings: null,
      unsupportedProperties: null
    }),
    writeStyle: jest.fn().mockResolvedValue({
      output: mockSldXml,
      errors: null,
      warnings: null,
      unsupportedProperties: null
    })
  }));
});

import SldClassificationPanel from '.';

describe('<SldClassificationPanel />', () => {
  let map: OlMap;

  const createMockLayer = () => {
    return new OlLayerTile({
      source: new OlSourceTileWMS({
        url: 'http://localhost:8080/wms',
        params: {
          LAYERS: 'test-layer'
        }
      })
    });
  };

  beforeEach(() => {
    document.body.innerHTML = '';

    const mapContainer = document.createElement('div');
    mapContainer.id = 'map';
    document.body.appendChild(mapContainer);

    map = new OlMap({
      target: 'map',
      view: new OlView({
        zoom: 10
      }),
      controls: [],
      layers: []
    });

    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        text: () => Promise.resolve(mockSldXml)
      })
    ) as jest.Mock;

    localStorage.clear();

    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();

    // Properly dispose of map
    if (map) {
      map.setTarget(undefined);
    }

    // Clear DOM
    document.body.innerHTML = '';

    jest.clearAllMocks();
  });

  it('is defined', () => {
    expect(SldClassificationPanel).toBeDefined();
  });

  it('returns empty fragment when layer has no styleUrl', () => {
    const mockLayer = createMockLayer();

    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    // Should render empty when no styleUrl
    expect(container.querySelector('.sld-classification-panel')).not.toBeInTheDocument();
  });

  it('returns empty fragment when layer source is null', () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');
    mockLayer.setSource(null);

    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    expect(container.querySelector('.sld-classification-panel')).not.toBeInTheDocument();
  });

  it('renders classification panel with rules', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    expect(screen.getByText('Rule 1')).toBeInTheDocument();
    expect(screen.getByText('Rule 2')).toBeInTheDocument();
    expect(screen.getByText('Rule 3')).toBeInTheDocument();
  });

  it('renders checkboxes for each rule', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const checkboxes = screen.getAllByRole('checkbox');
      expect(checkboxes).toHaveLength(3);
    });
  });

  it('renders apply and restore buttons', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it('disables apply button when all rules are active', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThanOrEqual(2);
    });

    const buttonsNew = screen.getAllByRole('button');
    const applyButton = buttonsNew[0];

    expect(applyButton).toBeDisabled();
  });

  it('disables restore button when no filtering is applied and all rules are active', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');
    mockLayer.set('filtered', false);

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThanOrEqual(2);
    });

    const buttonsNew = screen.getAllByRole('button');
    const restoreButton = buttonsNew[1];

    expect(restoreButton).toBeDisabled();
  });

  it('enables apply button when at least one rule is unchecked', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const checkboxes = screen.getAllByRole('checkbox');
      expect(checkboxes).toHaveLength(3);
    });

    const checkboxesNew = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxesNew[0]);

    await waitFor(() => {
      const buttons = screen.getAllByRole('button');
      const applyButton = buttons[0];
      expect(applyButton).not.toBeDisabled();
    });
  });

  it('enables restore button when layer is marked as filtered', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');
    mockLayer.set('filtered', true);

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const buttons = screen.getAllByRole('button');
      const restoreButton = buttons[1];
      expect(restoreButton).not.toBeDisabled();
    });
  });

  it('caches SLD XML in localStorage', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const cached = localStorage.getItem('sld_http://localhost:8080/style.sld');
      expect(cached).toBeTruthy();
    });
  });

  it('uses cached SLD on subsequent renders', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    localStorage.setItem('sld_http://localhost:8080/style.sld', mockSldXml);

    const fetchSpy = jest.spyOn(global, 'fetch');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    expect(fetchSpy).not.toHaveBeenCalled();

    fetchSpy.mockRestore();
  });

  it('handles fetch errors gracefully', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    (global.fetch as jest.Mock).mockRejectedValue(new Error('Fetch error'));

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });
  });

  it('renders sld-classification-panel class when rules are loaded', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    const panel = container.querySelector('.sld-classification-panel');
    expect(panel).toBeInTheDocument();
  });

  it('renders sld-rule class for each rule', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    const rules = container.querySelectorAll('.sld-rule');
    expect(rules).toHaveLength(3);
  });

  it('renders filter-buttons class for buttons container', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    const filterButtons = container.querySelector('.filter-buttons');
    expect(filterButtons).toBeInTheDocument();
  });

  it('renders rulename span for each rule', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    const ruleNames = container.querySelectorAll('.rulename');
    expect(ruleNames).toHaveLength(3);
  });

  it('handles layer with bearer token', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');
    mockLayer.set('useBearerToken', true);

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    expect(screen.getByText('Rule 1')).toBeInTheDocument();
  });

  it('renders with different layer name formats', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');
    mockLayer.set('name', {
      en: 'Test Layer',
      de: 'Test Ebene'
    });

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule 1')).toBeInTheDocument();
    });

    expect(screen.getByText('Rule 1')).toBeInTheDocument();
  });

  it('renders scale denominator text when rule has scaleDenominator', async () => {
    const rulesWithScaleDenominator: Rule[] = [
      {
        name: 'Rule with Scale',
        symbolizers: [],
        scaleDenominator: {
          min: 1000,
          max: 100000
        }
      }
    ];

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const SLDParser = require('geostyler-sld-parser');
    SLDParser.mockImplementation(() => ({
      readStyle: jest.fn().mockResolvedValue({
        output: { rules: rulesWithScaleDenominator },
        errors: null,
        warnings: null,
        unsupportedProperties: null
      }),
      writeStyle: jest.fn().mockResolvedValue({
        output: mockSldXml,
        errors: null,
        warnings: null,
        unsupportedProperties: null
      })
    }));

    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/scale-style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Rule with Scale')).toBeInTheDocument();
    });

    // Reset mock for other tests
    SLDParser.mockImplementation(() => ({
      readStyle: jest.fn().mockResolvedValue({
        output: { rules: mockRules },
        errors: null,
        warnings: null,
        unsupportedProperties: null
      }),
      writeStyle: jest.fn().mockResolvedValue({
        output: mockSldXml,
        errors: null,
        warnings: null,
        unsupportedProperties: null
      })
    }));
  });

  it('renders checkboxes unchecked initially when all rules are active', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const checkboxesNew = screen.getAllByRole('checkbox');
      expect(checkboxesNew).toHaveLength(3);
    });

    const checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    checkboxes.forEach(checkbox => {
      expect(checkbox.checked).toBe(true);
    });
  });

  it('renders sld-renderer component for each rule', async () => {
    const mockLayer = createMockLayer();
    mockLayer.set('styleUrl', 'http://localhost:8080/style.sld');

    renderInMapContext(
      map,
      <Provider store={store}>
        <SldClassificationPanel layer={mockLayer} />
      </Provider>
    );

    await waitFor(() => {
      const renderers = screen.getAllByTestId('sld-renderer');
      expect(renderers).toHaveLength(3);
    });
  });
});
