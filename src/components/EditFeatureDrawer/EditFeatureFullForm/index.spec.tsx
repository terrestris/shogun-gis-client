import React from 'react';

import {
  cleanup,
  screen,
  waitFor
} from '@testing-library/react';

import { Feature as FeatureGeoJson } from 'geojson';
import OlLayerTile from 'ol/layer/Tile';
import OlMap from 'ol/Map';
import OlSourceTileWMS from 'ol/source/TileWMS';
import OlView from 'ol/View';

import { Provider } from 'react-redux';

import { renderInMapContext } from '@terrestris/react-util/dist/Util/rtlTestUtils';

import { store } from '../../../store/store';

import EditFeatureFullForm from '.';

const mockDispatch = jest.fn();
const mockExecuteGetFeature = jest.fn();

jest.mock('../../../hooks/useAppDispatch', () => () => mockDispatch);
jest.mock('../../../hooks/useAppSelector', () => jest.fn(() => false));
jest.mock('../../../hooks/useSHOGunAPIClient', () => jest.fn(() => ({
  getBasePath: () => 'http://localhost:8080/'
})));
jest.mock('../../../hooks/useExecuteGetFeature', () => () => mockExecuteGetFeature);
jest.mock('../../../hooks/useConvertImageUrl', () => jest.fn(() => jest.fn()));
jest.mock('../../../hooks/useLocalize', () => jest.fn(() => (val: any) => val.name || val));
jest.mock('../EditFeatureGeometryToolbar', () => {
  const EditFeatureGeometryToolbar = () => <div data-testid="geometry-toolbar" />;
  EditFeatureGeometryToolbar.displayName = 'EditFeatureGeometryToolbar';
  return EditFeatureGeometryToolbar;
});
jest.mock('../EditFeatureToolbar', () => {
  const EditFeatureToolbar = (props: any) => {
    // Store callbacks for testing
    (window as any).editFeatureToolbarProps = props;
    return <div data-testid="feature-toolbar" />;
  };
  EditFeatureToolbar.displayName = 'EditFeatureToolbar';
  return EditFeatureToolbar;
});
jest.mock('../EditFeatureTabs', () => {
  const EditFeatureTabs = () => <div data-testid="feature-tabs" />;
  EditFeatureTabs.displayName = 'EditFeatureTabs';
  return EditFeatureTabs;
});

describe('<EditFeatureFullForm />', () => {
  let map: OlMap;

  const mockFeature: FeatureGeoJson = {
    type: 'Feature',
    geometry: {
      coordinates: [0, 0],
      type: 'Point'
    },
    id: 'feature-1',
    properties: {
      name: 'Test Feature'
    }
  };

  const mockLayer = new OlLayerTile({
    source: new OlSourceTileWMS()
  });

  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>';

    map = new OlMap({
      target: 'map',
      view: new OlView({
        zoom: 10
      }),
      controls: [],
      layers: []
    });

    jest.clearAllMocks();
    (window as any).editFeatureToolbarProps = undefined;
  });

  afterEach(() => {
    cleanup();
  });

  it('is defined', () => {
    expect(EditFeatureFullForm).toBeDefined();
  });

  it('can be rendered', () => {
    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <EditFeatureFullForm
          feature={mockFeature}
          layer={mockLayer}
        />
      </Provider>
    );
    expect(container).toBeVisible();
  });

  it('renders all main child components', () => {
    renderInMapContext(
      map,
      <Provider store={store}>
        <EditFeatureFullForm
          feature={mockFeature}
          layer={mockLayer}
        />
      </Provider>
    );

    expect(screen.getByTestId('geometry-toolbar')).toBeInTheDocument();
    expect(screen.getByTestId('feature-toolbar')).toBeInTheDocument();
    expect(screen.getByTestId('feature-tabs')).toBeInTheDocument();
  });

  it('does not render error alert when no error', () => {
    const { container } = renderInMapContext(
      map,
      <Provider store={store}>
        <EditFeatureFullForm
          feature={mockFeature}
          layer={mockLayer}
        />
      </Provider>
    );

    const alert = container.querySelector('.error-alert');
    expect(alert).not.toBeInTheDocument();
  });

  describe('Error handling callbacks', () => {
    it('displays error message from string error', async () => {
      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={mockFeature}
            layer={mockLayer}
          />
        </Provider>
      );

      await waitFor(() => {
        expect((window as any).editFeatureToolbarProps).toBeDefined();
      });

      const onSaveError = (window as any).editFeatureToolbarProps.onSaveError;
      const errorMessage = 'Save failed: Invalid geometry';

      onSaveError(errorMessage);

      await waitFor(() => {
        const alert = container.querySelector('.error-alert');
        expect(alert).toBeInTheDocument();
        expect(alert?.textContent).toContain(errorMessage);
      });
    });

    it('displays formatted error message from ValidateErrorEntity', async () => {
      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={mockFeature}
            layer={mockLayer}
          />
        </Provider>
      );

      await waitFor(() => {
        expect((window as any).editFeatureToolbarProps).toBeDefined();
      });

      const onSaveError = (window as any).editFeatureToolbarProps.onSaveError;
      const error = {
        errorFields: [
          { errors: ['Field name is required'] },
          { errors: ['Field value must be positive'] }
        ]
      };

      onSaveError(error);

      await waitFor(() => {
        const alert = container.querySelector('.error-alert');
        expect(alert).toBeInTheDocument();
      });
    });

    it('displays default error message for unknown error type', async () => {
      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={mockFeature}
            layer={mockLayer}
          />
        </Provider>
      );

      await waitFor(() => {
        expect((window as any).editFeatureToolbarProps).toBeDefined();
      });

      const onSaveError = (window as any).editFeatureToolbarProps.onSaveError;
      onSaveError({ unknownErrorType: 'test' });

      await waitFor(() => {
        const alert = container.querySelector('.error-alert');
        expect(alert).toBeInTheDocument();
      });
    });

    it('handles undefined error gracefully', async () => {
      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={mockFeature}
            layer={mockLayer}
          />
        </Provider>
      );

      await waitFor(() => {
        expect((window as any).editFeatureToolbarProps).toBeDefined();
      });

      const onSaveError = (window as any).editFeatureToolbarProps.onSaveError;
      onSaveError(undefined);

      await waitFor(() => {
        const alert = container.querySelector('.error-alert');
        expect(alert).toBeInTheDocument();
      });
    });

    it('clears error message and clears feature from store on delete success', async () => {
      renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={mockFeature}
            layer={mockLayer}
          />
        </Provider>
      );

      await waitFor(() => {
        expect((window as any).editFeatureToolbarProps).toBeDefined();
      });

      const onDeleteSuccess = (window as any).editFeatureToolbarProps.onDeleteSuccess;
      onDeleteSuccess();

      await waitFor(() => {
        expect(mockDispatch).toHaveBeenCalled();
      });
    });

    it('displays delete error message', async () => {
      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={mockFeature}
            layer={mockLayer}
          />
        </Provider>
      );

      await waitFor(() => {
        expect((window as any).editFeatureToolbarProps).toBeDefined();
      });

      const onDeleteError = (window as any).editFeatureToolbarProps.onDeleteError;
      onDeleteError();

      await waitFor(() => {
        const alert = container.querySelector('.error-alert');
        expect(alert).toBeInTheDocument();
      });
    });
  });

  describe('Feature rendering with various property configurations', () => {
    it('renders with simple string properties', () => {
      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={mockFeature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with numeric properties', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        properties: {
          id: 123,
          value: 456.789
        }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with boolean properties', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        properties: {
          active: true,
          archived: false
        }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with null properties', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        properties: null
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with empty properties object', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        properties: {}
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with mixed property types', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        properties: {
          stringProp: 'value',
          numberProp: 42,
          boolProp: true,
          nullProp: null
        }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });
  });

  describe('Feature rendering with different geometries', () => {
    it('renders with LineString geometry', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: [[0, 0], [1, 1]]
        },
        properties: { name: 'Line' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with Polygon geometry', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]
        },
        properties: { name: 'Polygon' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with MultiPoint geometry', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'MultiPoint',
          coordinates: [[0, 0], [1, 1]]
        },
        properties: { name: 'MultiPoint' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with MultiLineString geometry', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'MultiLineString',
          coordinates: [[[0, 0], [1, 1]], [[2, 2], [3, 3]]]
        },
        properties: { name: 'MultiLineString' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with MultiPolygon geometry', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'MultiPolygon',
          coordinates: [[[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]]
        },
        properties: { name: 'MultiPolygon' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });
  });

  describe('Feature with different ID types', () => {
    it('renders with no feature id', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        properties: { name: 'No ID' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with numeric feature id', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        id: 123,
        properties: { name: 'Numeric ID' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with string feature id', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        id: 'feature-string-id',
        properties: { name: 'String ID' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with zero as feature id', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        id: 0,
        properties: { name: 'Zero ID' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });

    it('renders with UUID-like feature id', () => {
      const feature: FeatureGeoJson = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [0, 0]
        },
        id: '550e8400-e29b-41d4-a716-446655440000',
        properties: { name: 'UUID ID' }
      };

      const { container } = renderInMapContext(
        map,
        <Provider store={store}>
          <EditFeatureFullForm
            feature={feature}
            layer={mockLayer}
          />
        </Provider>
      );

      expect(container).toBeVisible();
    });
  });
});
