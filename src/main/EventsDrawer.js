import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Drawer, IconButton, List, ListItemButton, ListItemText, Toolbar, Typography, Box, TextField, Button,
} from '@mui/material';
import { makeStyles } from '@mui/styles';
import DeleteIcon from '@mui/icons-material/Delete';
import PhoneIcon from '@mui/icons-material/Phone';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import { formatNotificationTitle, formatTime } from '../common/util/formatter';
import { useTranslation } from '../common/components/LocalizationProvider';
import { eventsActions } from '../store';
import { usePreference } from '../common/util/preferences';
import { useCatch } from '../reactHelper';

const useStyles = makeStyles((theme) => ({
  drawer: {
    width: theme.dimensions.eventsDrawerWidth,
  },
  toolbar: {
    paddingLeft: theme.spacing(2),
    paddingRight: theme.spacing(2),
  },
  title: {
    flexGrow: 1,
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
}));

const EventsDrawer = ({ open, onClose }) => {
  const dispatch = useDispatch();
  const classes = useStyles();
  const t = useTranslation();

  const events = useSelector((state) => state.events.items);

  // const handleDelete = (e, deviceEvent) => {
  //   e.stopPropagation();
  //   dispatch(eventsActions.delete(deviceEvent));
  // };

  // const handleDeleteMissedEvent = (e, deviceEvent, canDelete) => {
  //   e.stopPropagation();
  //   if (canDelete) {
  //     setMissedAlerts(missedAlerts.filter((event) => event.id !== deviceEvent.id));
  //   }
  // };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
    >
      <Toolbar className={classes.toolbar} disableGutters>
        <Typography variant="h6" className={classes.title}>
          {t('reportEvents')}
        </Typography>
        <IconButton size="small" color="inherit" onClick={() => dispatch(eventsActions.deleteAll())}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Toolbar>
      <List className={classes.drawer} dense>
        {events.map((event) => (
          <Notification key={event.id} event={event} />
        ))}
      </List>
    </Drawer>
  );
};

const Notification = ({ event }) => {
  const navigate = useNavigate();
  const t = useTranslation();
  const classes = useStyles();
  const currentUser = useSelector((state) => state.session.user);

  const hours12 = usePreference('twelveHourFormat');

  const devices = useSelector((state) => state.devices.items);

  const formatType = (event) => formatNotificationTitle(t, {
    type: event.type,
    attributes: {
      alarms: event.attributes.alarm,
    },
  });

  const [open, setOpen] = useState(false);
  // eslint-disable-next-line no-unused-vars
  // const [canDelete, setCanDelete] = useState(removable);
  // eslint-disable-next-line no-unused-vars
  const [saved, setSaved] = useState(event.attributes.ackWeb);
  const [ackText, setAckText] = useState('');

  const handleOpen = (e) => {
    e.stopPropagation();
    setOpen((open) => !open);
  };

  const handleSubmit = useCatch(async (e) => {
    e.stopPropagation();
    setSaved(true);
    setOpen((open) => !open);
    const response = await fetch(`/api/events/ack?eventId=${event.id}&ack=${ackText}&username=${currentUser.name}`);
    if (response.ok) {
      // setSaved((saved) => !saved);
      // onDelete(e, event, true);
      // setCanDelete(true);
    } else {
      throw Error(await response.text());
    }
  });

  return (
    <>
      <ListItemButton
        key={event.id}
        onClick={() => navigate(`/event/${event.id}`)}
        disabled={!event.id}
      >
        <ListItemText
          primary={`${devices[event.deviceId]?.name} • ${formatType(event)}`}
          secondary={formatTime(event.eventTime, 'seconds', hours12)}
        />
        <Box sx={{ display: 'flex' }}>
          <IconButton size="small" onClick={handleOpen}>
            <ThumbUpIcon fontSize="small" className={open ? classes.positive : (saved ? classes.neutral : classes.negative)} />
          </IconButton>
          {/* <IconButton size="small" onClick={(e) => onDelete(e, event, canDelete)}>
            <DeleteIcon fontSize="small" className={classes.neutral} />
          </IconButton> */}
        </Box>
      </ListItemButton>
      {open && (
        <Box
          component="form"
          noValidate
          autoComplete="off"
          onSubmit={handleSubmit}
          p={2}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <PhoneIcon fontSize="small" sx={{ marginRight: 0.5, marginBottom: 0.5 }} />
            <Typography variant="overline" display="block" gutterBottom>
              {`${devices[event.deviceId].contact ? devices[event.deviceId].contact : 'Contact Not Found.'}`}
            </Typography>
          </Box>
          <TextField
            id="notification-ack"
            placeholder="Write Note"
            fullWidth
            focused
            variant="standard"
            value={ackText}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setAckText(e.currentTarget.value)}
          />
          <Box
            sx={{ display: 'flex', justifyContent: 'end' }}
          >
            <Button
              onClick={handleSubmit}
            >
              ACK
            </Button>
          </Box>
        </Box>
      )}
    </>
  );
};

export default EventsDrawer;
