import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import makeStyles from '@mui/styles/makeStyles';
import {
  IconButton, Tooltip, Avatar, ListItemAvatar, ListItemText, ListItemButton,
} from '@mui/material';
import BatteryFullIcon from '@mui/icons-material/BatteryFull';
import BatteryChargingFullIcon from '@mui/icons-material/BatteryChargingFull';
import Battery60Icon from '@mui/icons-material/Battery60';
import BatteryCharging60Icon from '@mui/icons-material/BatteryCharging60';
import Battery20Icon from '@mui/icons-material/Battery20';
import BatteryCharging20Icon from '@mui/icons-material/BatteryCharging20';
import ErrorIcon from '@mui/icons-material/Error';
// import GarageIcon from '@mui/icons-material/Garage';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import moment from 'moment';
import { devicesActions, replayActions } from '../store';
import {
  formatAlarm, formatPercentage, formatStatus, getStatusColor,
} from '../common/util/formatter';
import { useTranslation } from '../common/components/LocalizationProvider';
import { mapIconKey, mapIcons } from '../map/core/preloadImages';
import { useAdministrator } from '../common/util/permissions';
import { ReactComponent as EngineIcon } from '../resources/images/data/engine.svg';
import { useAttributePreference } from '../common/util/preferences';

const useStyles = makeStyles((theme) => ({
  icon: {
    width: '25px',
    height: '25px',
    filter: 'brightness(0) invert(1)',
  },
  batteryText: {
    fontSize: '0.75rem',
    fontWeight: 'normal',
    lineHeight: '0.875rem',
  },
  positive: {
    color: theme.palette.colors.positive,
  },
  medium: {
    color: theme.palette.colors.medium,
  },
  negative: {
    color: theme.palette.colors.negative,
  },
  neutral: {
    color: theme.palette.colors.neutral,
  },
  blue: {
    color: theme.palette.colors.blue,
  },
}));

const DeviceRow = ({ data, index, style }) => {
  const navigate = useNavigate();
  const classes = useStyles();
  const dispatch = useDispatch();
  const t = useTranslation();

  const admin = useAdministrator();

  const item = data[index];
  const position = useSelector((state) => state.session.positions[item.id]);

  const geofences = useSelector((state) => state.geofences.items);

  const devicePrimary = useAttributePreference('devicePrimary', 'name');
  const deviceSecondary = useAttributePreference('deviceSecondary', '');

  const formatProperty = (key) => {
    if (key === 'geofenceIds') {
      const geofenceIds = item[key] || [];
      return geofenceIds
        .filter((id) => geofences.hasOwnProperty(id))
        .map((id) => geofences[id].name)
        .join(', ');
    }
    return item[key];
  };

  const secondaryText = () => {
    let status;
    if (item.status === 'online' || !item.lastUpdate) {
      status = formatStatus(item.status, t);
    } else {
      status = moment(item.lastUpdate).fromNow();
    }
    return (
      <>
        {deviceSecondary && item[deviceSecondary] && `${formatProperty(deviceSecondary)} • `}
        <span className={classes[getStatusColor(item.status)]}>{status}</span>
      </>
    );
  };

  const getTimeSince = (time) => {
    if (!time) {
      return 'Time not available';
    }
    const timestamp = new Date(time);
    const currentTime = new Date().getTime();
    const timeDifference = currentTime - timestamp;

    const secondsInAMinute = 60;
    const minutesInAnHour = 60;
    const hoursInADay = 24;
    const secondsInAnHour = secondsInAMinute * minutesInAnHour;
    const secondsInADay = secondsInAnHour * hoursInADay;

    let timeSince;

    if (timeDifference < secondsInAMinute * 1000) {
      timeSince = `${Math.round(timeDifference / 1000)} Seconds`;
    } else if (timeDifference < secondsInAnHour * 1000) {
      timeSince = `${Math.round(timeDifference / (1000 * secondsInAMinute))} Minutes`;
    } else if (timeDifference < secondsInADay * 1000) {
      timeSince = `${Math.round(timeDifference / (1000 * secondsInAnHour))} Hours`;
    } else {
      timeSince = `${Math.round(timeDifference / (1000 * secondsInADay))} Days`;
    }

    return `Since ${timeSince}`;
  };

  const handleDoubleClick = () => {
    dispatch(replayActions.setToday());
    navigate('/replay');
  };

  const getEngineStatus = () => {
    const { engineStatus } = item.attributes;
    if (engineStatus === false) {
      return 'Engine: Killed';
    }

    return `${t('positionIgnition')}: ${position.attributes.ignition ? 'On' : 'Off'}`;
  };

  const getEngineStyle = () => {
    const { engineStatus } = item.attributes;
    if (engineStatus === false) {
      return classes.negative;
    }
    return position.attributes.ignition ? classes.positive : classes.neutral;
  };

  const getMotionTitle = () => {
    const { ignition, motion } = position.attributes;

    let title = '';

    if (motion && ignition) {
      title = `Moving: ${getTimeSince(item.attributes.motionTime)}`;
    } else if (ignition) {
      title = `Idle: ${getTimeSince(item.attributes.motionTime)}`;
    } else {
      title = `Stopped: ${getTimeSince(item.attributes.motionTime)}`;
    }

    return title;
  };

  const getMotionStyle = () => {
    const { ignition, motion } = position.attributes;

    if (motion && ignition) {
      return classes.positive;
    // eslint-disable-next-line no-else-return
    } else if (ignition) {
      return classes.blue;
    } else {
      return classes.negative;
    }
  };

  return (
    <div style={style}>
      <ListItemButton
        key={item.id}
        onClick={() => dispatch(devicesActions.select(item.id))}
        onDoubleClick={handleDoubleClick}
        disabled={!admin && item.disabled}
      >
        <ListItemAvatar>
          <Avatar>
            <img className={classes.icon} src={mapIcons[mapIconKey(item.category)]} alt="" />
          </Avatar>
        </ListItemAvatar>
        <ListItemText
          primary={formatProperty(devicePrimary)}
          primaryTypographyProps={{ noWrap: true }}
          secondary={secondaryText()}
          secondaryTypographyProps={{ noWrap: true }}
        />
        {position && (
          <>
            <Tooltip title={getMotionTitle()}>
              <IconButton size="small">
                <DirectionsCarIcon fontSize="small" className={getMotionStyle()} />
              </IconButton>
            </Tooltip>
            {/* {item.motionState && (
              <Tooltip title={`Moving: ${getTimeSince(item.attributes.motionTime)}`}>
                <IconButton size="small">
                  <DirectionsCarIcon fontSize="small" className={classes.positive} />
                </IconButton>
              </Tooltip>
            )}
            {item.motionState !== null && item.motionState === false && (
              <Tooltip title={`Stopped: ${getTimeSince(item.attributes.motionTime)}`}>
                <IconButton size="small">
                  <GarageIcon fontSize="small" className={classes.neutral} />
                </IconButton>
              </Tooltip>
            )} */}
            {position.attributes.hasOwnProperty('alarm') && (
              // Icon Alarm
              <Tooltip title={`${t('eventAlarm')}: ${formatAlarm(position.attributes.alarm, t)}`}>
                <IconButton size="small">
                  <ErrorIcon fontSize="small" className={classes.negative} />
                </IconButton>
              </Tooltip>
            )}
            {position.attributes.hasOwnProperty('ignition') && (
              // Icon Ignition
              <Tooltip title={getEngineStatus()}>
                <IconButton size="small">
                  <EngineIcon width={20} height={20} className={getEngineStyle()} />
                </IconButton>
              </Tooltip>
            )}
            {position.attributes.hasOwnProperty('batteryLevel') && (
              // Icon Battery
              <Tooltip title={`${t('positionBatteryLevel')}: ${formatPercentage(position.attributes.batteryLevel)}`}>
                <IconButton size="small">
                  {position.attributes.batteryLevel > 70 ? (
                    position.attributes.charge
                      ? (<BatteryChargingFullIcon fontSize="small" className={classes.positive} />)
                      : (<BatteryFullIcon fontSize="small" className={classes.positive} />)
                  ) : position.attributes.batteryLevel > 30 ? (
                    position.attributes.charge
                      ? (<BatteryCharging60Icon fontSize="small" className={classes.medium} />)
                      : (<Battery60Icon fontSize="small" className={classes.medium} />)
                  ) : (
                    position.attributes.charge
                      ? (<BatteryCharging20Icon fontSize="small" className={classes.negative} />)
                      : (<Battery20Icon fontSize="small" className={classes.negative} />)
                  )}
                </IconButton>
              </Tooltip>
            )}
          </>
        )}
      </ListItemButton>
    </div>
  );
};

export default DeviceRow;
