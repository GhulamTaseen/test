/* eslint-disable no-undef */
/* eslint-disable no-restricted-globals */
/* eslint-disable arrow-parens */
import { useEffect } from 'react';
import maplibregl from 'maplibre-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import { useDispatch } from 'react-redux';
import { map } from '../core/MapView';
import { errorsActions } from '../../store';
import './PoiPins.css';

const api = '/api/poi';
const minZoom = 14;
// eslint-disable-next-line no-var
var points = [];
// eslint-disable-next-line no-var
var drawControl = new MapboxDraw({
  displayControlsDefault: false,
  controls: {
    point: true,
    trash: true,
  },
});

function setLoaderVisible(isBusy) {
  document.getElementById('loader').style.display = (isBusy ? 'block' : 'none');
}

function getUrlToFetchPoints() {
  const bounds = map.getBounds();

  const north = bounds.getNorth();
  const south = bounds.getSouth();
  const east = bounds.getEast();
  const west = bounds.getWest();

  return `${api}?south=${south}&north=${north}&west=${west}&east=${east}`;
}

function removeMarkers(pointsList) {
  pointsList.forEach(p => p.marker.remove());
  pointsList.splice(0, pointsList.length);
}

function unloadPoints() {
  removeMarkers(points);
}

function setInstructionsVisible(isVisible) {
  document.getElementById('instructions').style.display = (isVisible ? 'block' : 'none');
}

const PoiPins = () => {
  //   const id = useId();

  //   useEffect(() => {
  //     map.addSource(id, {
  //       type: 'geojson',
  //       data: {
  //         type: 'FeatureCollection',
  //         features: [],
  //       },
  //     });
  //     map.addLayer({
  //       id,
  //       type: 'symbol',
  //       source: id,
  //       layout: {
  //         'icon-image': '{category}-{color}',
  //         'icon-allow-overlap': true,
  //       },
  //     });
  //     return () => {
  //       if (map.getLayer(id)) {
  //         map.removeLayer(id);
  //       }
  //       if (map.getSource(id)) {
  //         map.removeSource(id);
  //       }
  //     };
  //   }, []);

  const dispatch = useDispatch();

  function createMarker(point, isSaved = true) {
    // eslint-disable-next-line prefer-const
    let { id, address, lon, lat } = point;
    // Textarea for Address
    const textArea = document.createElement('textarea');
    textArea.className = 'form-control address';
    textArea.rows = 5;
    textArea.cols = 30;

    if (isSaved) {
      textArea.disabled = true;
      textArea.value = address;
    } else {
      textArea.placeholder = 'Please enter address of this place here.';
    }

    const textAreaContainer = document.createElement('div');
    textAreaContainer.appendChild(textArea);

    // Edit Button
    const editSaveButton = document.createElement('button');
    editSaveButton.className = 'btn btn-primary button';
    editSaveButton.innerText = (isSaved ? 'Edit' : 'Save');

    // Delete Button
    const deleteButton = document.createElement('button');
    deleteButton.className = 'btn btn-danger button';
    deleteButton.innerText = 'Delete';

    // Button Container
    const btnContainer = document.createElement('div');
    btnContainer.className = 'btn-container';
    btnContainer.appendChild(editSaveButton);
    btnContainer.appendChild(deleteButton);

    // Popup Container
    const popupContainer = document.createElement('div');
    popupContainer.className = 'modal-content';

    if (isSaved) {
      // ID
      const span = document.createElement('span');
      span.className = 'badge badge-light';
      span.innerHTML = id;
      // ID Container
      const idContainer = document.createElement('div');
      idContainer.className = 'id';
      idContainer.appendChild(span);
      popupContainer.appendChild(idContainer);
    }

    popupContainer.appendChild(textAreaContainer);
    popupContainer.appendChild(btnContainer);

    // Popup
    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: true,
    }).setDOMContent(popupContainer);

    // Marker
    const marker = new maplibregl.Marker();
    marker.setLngLat([lon, lat]).setPopup(popup);

    if (!isSaved) {
      marker.setDraggable(true);
      editSaveButton.disabled = true;
    }

    // Event Listeners

    // Marker Dragged
    marker.on('dragend', () => {
      if (textArea.value.length === 0) return;
      const lngLat = marker.getLngLat();
      lon = lngLat.lng;
      lat = lngLat.lat;
      editSaveButton.className = 'btn btn-info button';
      editSaveButton.innerText = (isSaved ? 'Update' : 'Save');
      editSaveButton.disabled = false;
    });

    textArea.addEventListener('input', () => {
      if (textArea.value.length === 0) {
        editSaveButton.disabled = true;
        return;
      }

      if (!isSaved || textArea.value !== address) {
        editSaveButton.className = 'btn btn-info button';
        editSaveButton.innerText = (isSaved ? 'Update' : 'Save');
        editSaveButton.disabled = false;
      } else {
        editSaveButton.className = 'btn btn-primary button';
        editSaveButton.innerText = 'Edit';
        editSaveButton.disabled = true;
      }
    });

    // Edit/Save
    // eslint-disable-next-line no-unused-vars
    editSaveButton.addEventListener('click', (e) => {
      // Make Pin Editable
      if (editSaveButton.innerText === 'Edit') {
        editSaveButton.disabled = true;
        textArea.disabled = false;
        marker.setDraggable(true);
        return;
      }

      // Save new Pin on Server
      if (!isSaved) {
        setLoaderVisible(true);
        fetch(api, {
          method: 'POST',
          body: JSON.stringify({
            id: 0,
            address: textArea.value,
            lon,
            lat,
          }),
          headers: {
            'Content-Type': 'application/json',
          },
        })
          // eslint-disable-next-line no-unused-vars
          .then((response) => {
            setLoaderVisible(false);
            editSaveButton.innerText = 'Saved';
            editSaveButton.disabled = true;
            setTimeout(() => {
              editSaveButton.className = 'btn btn-primary button';
              editSaveButton.innerText = 'Edit';
              editSaveButton.disabled = false;
              isSaved = true;
            }, 3000);
          })
          .catch(error => {
            setLoaderVisible(false);
            dispatch(errorsActions.push(error.message));
          });

        return;
      }

      // Update Pin on Server
      setLoaderVisible(true);

      fetch(`${api}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          id,
          address: textArea.value,
          lon,
          lat,
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      })
        // eslint-disable-next-line no-unused-vars
        .then(response => response.json()).then(data => {
          setLoaderVisible(false);
          editSaveButton.innerText = 'Updated';
          editSaveButton.disabled = true;
          setTimeout(() => {
            editSaveButton.className = 'btn btn-primary button';
            editSaveButton.innerText = 'Edit';
            editSaveButton.disabled = false;
          }, 3000);
        })
        .catch(error => {
          setLoaderVisible(false);
          dispatch(errorsActions.push(error.message));
        });
    });

    // Delete
    // eslint-disable-next-line no-unused-vars
    deleteButton.addEventListener('click', (e) => {
      if (isSaved) {
        const text = 'Do you realy want to delete this pin?';
        // eslint-disable-next-line no-alert
        if (confirm(text) === true) {
          setLoaderVisible(true);
          fetch(`${api}/${id}`, {
            method: 'DELETE',
          })
            .then(response => {
              if (response.ok) {
                setLoaderVisible(false);
                marker.remove();
              } else {
                // eslint-disable-next-line no-alert
                alert('Server delete operation failed.');
              }
            })
            .catch(error => {
              dispatch(errorsActions.push(error.message));
            });
        }
      } else {
        marker.remove();
      }
    });

    marker.addTo(map);
    return marker;
  }

  function addMarkers(pointsList) {
    pointsList.forEach((point) => {
      const marker = createMarker(point);
      point.marker = marker;
    });
  }

  const loadPoints = () => {
    const url = getUrlToFetchPoints();
    fetch(url)
      .then(response => response.json())
      .then(data => {
        setLoaderVisible(false);
        if (data) {
          points.push(...data);
          addMarkers(points);
        }
      })
      .catch(error => {
        setLoaderVisible(false);
        dispatch(errorsActions.push(error.message));
      });
  };

  useEffect(() => {
    const currentZoom = map.getZoom();
    if (currentZoom >= minZoom) {
      loadPoints();
    } else {
      setInstructionsVisible(true);
    }
    return () => {
      setLoaderVisible(false);
      setInstructionsVisible(false);
      unloadPoints();
    };
  }, []);

  useEffect(() => {
    const listener = async () => {
      const currentZoom = map.getZoom();
      if (currentZoom <= minZoom && points.length > 0) {
        unloadPoints();
        setInstructionsVisible(true);
      } else if (currentZoom > minZoom && points.length === 0) {
        setInstructionsVisible(false);
        loadPoints();
      }
    };
    map.on('zoomend', listener);
    return () => map.off('zoomend', listener);
  }, []);

  useEffect(() => {
    const listener = async () => {
      const currentZoom = map.getZoom();
      if (currentZoom >= minZoom) {
        unloadPoints();
        loadPoints();
      }
    };
    map.on('dragend', listener);
    return () => map.off('dragend', listener);
  }, []);

  useEffect(() => {
    map.addControl(drawControl, 'top-right');
    return () => {
      map.removeControl(drawControl);
    };
  }, []);

  useEffect(() => {
    const listener = async (event) => {
      drawControl.trash();
      const { coordinates } = event.features[0].geometry;
      const point = {
        id: 0,
        lon: coordinates[0],
        lat: coordinates[1],
        address: '',
      };
      const isSaved = false;
      createMarker(point, isSaved);
    };
    map.on('draw.create', listener);
    return () => map.off('draw.create', listener);
  }, []);

  return null;
};

export default PoiPins;
