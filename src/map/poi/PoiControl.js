import { useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { sessionActions } from '../../store';
import { map } from '../core/MapView';
import './poi.css';

const statusClass = (status) => `maplibregl-ctrl-icon maplibre-ctrl-poi maplibre-ctrl-poi-${status}`;

class POIControl {
  constructor(eventHandler) {
    this.eventHandler = eventHandler;
  }

  onAdd() {
    this.button = document.createElement('button');
    this.button.className = statusClass('off');
    this.button.type = 'button';
    this.button.onclick = () => this.eventHandler(this);

    this.container = document.createElement('div');
    this.container.className = 'maplibregl-ctrl-group maplibregl-ctrl';
    this.container.appendChild(this.button);

    return this.container;
  }

  onRemove() {
    this.container.parentNode.removeChild(this.container);
  }

  setEnabled(enabled) {
    this.button.className = statusClass(enabled ? 'on' : 'off');
  }
}

const PoiControl = () => {
  const dispatch = useDispatch();
  const showPOI = useSelector((state) => !!state.session.showPOI);

  const onClick = () => {
    dispatch(sessionActions.toggleShowPOI());
  };

  const control = useMemo(() => new POIControl(onClick), [onClick]);

  useEffect(() => {
    map.addControl(control);
    return () => map.removeControl(control);
  }, [onClick]);

  useEffect(() => {
    control.setEnabled(showPOI);
  }, [showPOI]);

  return null;
};

export default PoiControl;
