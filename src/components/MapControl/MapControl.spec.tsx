import React from 'react';

import { render } from '@testing-library/react';

import { Map } from 'ol';
import { Control as OlControl } from 'ol/control';

import * as useMapModule from '@terrestris/react-util/dist/Hooks/useMap/useMap';

import MapControl from './index';

jest.mock('ol/control');
jest.mock('@terrestris/react-util/dist/Hooks/useMap/useMap');
jest.mock('react-dom', () => ({
  ...jest.requireActual('react-dom'),
  createPortal: (children: any, element: any) => {
    // eslint-disable-next-line no-underscore-dangle
    (element as any).__testChildren = children;
    return children;
  }
}));

describe('MapControl', () => {
  let mockMap: Partial<Map>;
  let mockControl: Partial<OlControl>;
  let useMapSpy: jest.SpyInstance;
  let createdElement: HTMLDivElement | null = null;

  beforeEach(() => {
    jest.clearAllMocks();

    mockControl = {
      setMap: jest.fn(),
      getMap: jest.fn()
    };

    mockMap = {
      addControl: jest.fn(),
      removeControl: jest.fn()
    };

    (OlControl as jest.MockedClass<typeof OlControl>).mockImplementation((options: any) => {
      createdElement = options.element;
      return mockControl as OlControl;
    });

    useMapSpy = jest.spyOn(useMapModule, 'useMap').mockReturnValue(mockMap as Map);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    createdElement = null;
  });

  it('should be defined', () => {
    expect(MapControl).toBeDefined();
  });

  it('should render children', () => {
    const { container } = render(
      <MapControl>
        <div data-testid="test-child">Test Control Content</div>
      </MapControl>
    );

    expect(container.querySelector('[data-testid="test-child"]')).toBeInTheDocument();
  });

  it('should add OlControl to map when mounted', () => {
    render(
      <MapControl>
        <div>Test</div>
      </MapControl>
    );

    expect(OlControl).toHaveBeenCalled();
    expect(mockMap.addControl).toHaveBeenCalledWith(expect.any(Object));
  });

  it('should remove control from map on unmount', () => {
    const { unmount } = render(
      <MapControl>
        <div>Test</div>
      </MapControl>
    );

    unmount();

    expect(mockMap.removeControl).toHaveBeenCalled();
  });

  it('should set className with default classes', () => {
    render(
      <MapControl>
        <div>Test</div>
      </MapControl>
    );

    expect(createdElement?.className).toContain('ol-unselectable');
    expect(createdElement?.className).toContain('ol-control');
  });

  it('should include custom className along with default classes', () => {
    render(
      <MapControl className="custom-class">
        <div>Test</div>
      </MapControl>
    );

    expect(createdElement?.className).toContain('custom-class');
    expect(createdElement?.className).toContain('ol-unselectable');
    expect(createdElement?.className).toContain('ol-control');
  });

  it('should handle multiple custom classes', () => {
    render(
      <MapControl className="class1 class2">
        <div>Test</div>
      </MapControl>
    );

    expect(createdElement?.className).toContain('class1');
    expect(createdElement?.className).toContain('class2');
  });

  it('should not add control if map is undefined', () => {
    useMapSpy.mockReturnValue(undefined as unknown as Map);

    render(
      <MapControl>
        <div>Test</div>
      </MapControl>
    );

    expect(OlControl).not.toHaveBeenCalled();
    expect(mockMap.addControl).not.toHaveBeenCalled();
  });

  it('should handle complex children', () => {
    const { container } = render(
      <MapControl className="test-control">
        <div data-testid="child-element">
          <button>Click Me</button>
          <span>Some Text</span>
        </div>
      </MapControl>
    );

    const childElement = container.querySelector('[data-testid="child-element"]');
    expect(childElement).toBeInTheDocument();
    expect(childElement?.querySelector('button')).toBeInTheDocument();
    expect(childElement?.querySelector('span')).toBeInTheDocument();
  });

  it('should update control when map changes', () => {
    const { rerender } = render(
      <MapControl>
        <div>Test</div>
      </MapControl>
    );

    const newMockMap = {
      addControl: jest.fn(),
      removeControl: jest.fn()
    };

    useMapSpy.mockReturnValue(newMockMap as unknown as Map);

    rerender(
      <MapControl>
        <div>Test Updated</div>
      </MapControl>
    );

    expect(newMockMap.addControl).toHaveBeenCalled();
  });

  it('should trim className string to avoid extra spaces', () => {
    render(
      <MapControl className="   custom   ">
        <div>Test</div>
      </MapControl>
    );

    // The className should not have leading/trailing spaces
    expect(createdElement?.className).not.toMatch(/^\s/);
    expect(createdElement?.className).not.toMatch(/\s$/);
  });

  it('should pass element to OlControl constructor', () => {
    render(
      <MapControl className="test-class">
        <div>Test</div>
      </MapControl>
    );

    expect(OlControl).toHaveBeenCalledWith(expect.objectContaining({
      element: expect.any(HTMLDivElement)
    }));
  });

  it('should clean up on unmount', () => {
    const removeControlSpy = jest.fn();
    (mockMap.removeControl as jest.Mock) = removeControlSpy;

    const { unmount } = render(
      <MapControl>
        <div data-testid="test-element">Test</div>
      </MapControl>
    );

    unmount();

    expect(removeControlSpy).toHaveBeenCalled();
  });

  it('should handle empty className prop', () => {
    render(
      <MapControl className="">
        <div>Test</div>
      </MapControl>
    );

    // Should still have the default classes
    expect(createdElement?.className).toContain('ol-unselectable');
    expect(createdElement?.className).toContain('ol-control');
  });

  it('should reuse the same element across re-renders', () => {
    const { rerender } = render(
      <MapControl className="class1">
        <div>Test 1</div>
      </MapControl>
    );

    const firstElement = createdElement;

    rerender(
      <MapControl className="class2">
        <div>Test 2</div>
      </MapControl>
    );

    // The same div element instance should be reused
    expect(createdElement).toBe(firstElement);
  });
});
