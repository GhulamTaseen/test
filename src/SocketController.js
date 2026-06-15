/* eslint-disable prefer-template */
import React, { useRef } from 'react';
import { useDispatch, useSelector, connect } from 'react-redux';
import { IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import moment from 'moment';

import { useSnackbar } from 'notistack';
import { devicesActions, sessionActions } from './store';
import { useEffectAsync } from './reactHelper';
// import { useTranslation } from './common/components/LocalizationProvider';
// import { snackBarDurationLongMs } from './common/util/duration';

import alarm from './resources/alarm.mp3';
import { eventsActions } from './store/events';
import useFeatures from './common/util/useFeatures';
// import { useAttributePreference } from './common/util/preferences';

const logoutCode = 4000;

const SocketController = () => {
  const dispatch = useDispatch();
  // const t = useTranslation();

  const authenticated = useSelector((state) => !!state.session.user);
  const socketRef = useRef();
  const { enqueueSnackbar, closeSnackbar } = useSnackbar();

  // const soundEvents = useAttributePreference('soundEvents', '');
  // const soundAlarms = useAttributePreference('soundAlarms', 'sos');

  const features = useFeatures();

  const vertical = 'top';
  const horizontal = 'center';

  const connectSocket = () => {
    // eslint-disable-next-line no-undef
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // eslint-disable-next-line no-undef
    const socket = new WebSocket(`${protocol}//${window.location.host}/api/socket`);
    socketRef.current = socket;

    socket.onopen = () => {
      dispatch(sessionActions.updateSocket(true));
    };

    socket.onclose = async (event) => {
      dispatch(sessionActions.updateSocket(false));
      if (event.code !== logoutCode) {
        try {
          const devicesResponse = await fetch('/api/devices');
          if (devicesResponse.ok) {
            dispatch(devicesActions.update(await devicesResponse.json()));
          }
          const positionsResponse = await fetch('/api/positions', {
            headers: { 'Content-Type': 'application/json' },
          });
          if (positionsResponse.ok) {
            dispatch(sessionActions.updatePositions(await positionsResponse.json()));
          }
        } catch (error) {
          // ignore errors
        }
        setTimeout(() => connectSocket(), 60000);
      }
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.devices) {
        dispatch(devicesActions.update(data.devices));
      }
      if (data.positions) {
        dispatch(sessionActions.updatePositions(data.positions));
      }
      if (data.events) {
        if (!features.disableEvents) {
          dispatch(eventsActions.add(data.events));
          // eslint-disable-next-line array-callback-return
          data.events.map((event) => {
            enqueueSnackbar(event.attributes.message, {
              // eslint-disable-next-line react/no-unstable-nested-components
              action: (key) => (
                <IconButton size="small" color="inherit" onClick={() => closeSnackbar(key)}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              ),
              anchorOrigin: { horizontal, vertical },
              variant: 'error',
              persist: true,
            });
          });
          new Audio(alarm).play();
        }
      }
    };
  };

  const splitAndCleanList = (list) => list && list.split(',').filter((val) => val.trim() !== '');

  const isSentByWebToCompany = (event) => {
    const channels = splitAndCleanList(event.attributes.sentBy);
    if (channels && channels.includes('web')) {
      const users = splitAndCleanList(event.attributes.sentTo);
      if (users) {
        if (users.includes('admin') || users.includes('Manager') || users.includes('Operator')) {
          return true;
        }
      }
    }
    return false;
  };

  function loadEvents(devices) {
    const ids = Object.values(devices).map((device) => device.id);

    const from = moment().startOf('day');
    const to = moment().endOf('day');

    fetch(`/api/events/alarms?from=${from.toISOString()}&to=${to.toISOString()}`, {
      headers: { Accept: 'application/json' },
    }).then((response) => response.json()).then((data) => {
      if (data.length) {
        const alerts = [];
        data.forEach((event) => {
          if (ids.includes(event.deviceId) && isSentByWebToCompany(event)) {
            alerts.push(event);
          }
        });
        alerts.sort((a, b) => a.id - b.id);
        dispatch(eventsActions.addAll(alerts));
      }
    });
  }

  useEffectAsync(async () => {
    if (authenticated) {
      const response = await fetch('/api/devices');
      if (response.ok) {
        const devices = await response.json();
        dispatch(devicesActions.refresh(devices));
        loadEvents(devices);
      } else {
        throw Error(await response.text());
      }

      connectSocket();
      return () => {
        const socket = socketRef.current;
        if (socket) {
          socket.close(logoutCode);
        }
      };
    }
    return null;
  }, [authenticated]);

  return (
    // eslint-disable-next-line react/jsx-no-useless-fragment
    <></>
  );
};

export default connect()(SocketController);
