import React from 'react';
import { useSelector } from 'react-redux';
import Draggable from 'react-draggable';
import {
  Table, TableRow, TableBody, TableCell, Card, TableContainer, Typography, IconButton,
} from '@mui/material';
import makeStyles from '@mui/styles/makeStyles';
import CloseIcon from '@mui/icons-material/Close';
import { useTranslation } from './LocalizationProvider';

import useCommonDeviceAttributes from '../attributes/useCommonDeviceAttributes';
import useDefaultDeviceAttributes from '../attributes/useDefaultDeviceAttributes';
import useDeviceAttributes from '../attributes/useDeviceAttributes';

const useStyles = makeStyles((theme) => ({
  card: {
    // width: theme.dimensions.popupMaxWidth,
    borderRadius: 0,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing(1, 1, 1, 2),
  },
  content: {
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
  },
  negative: {
    color: theme.palette.colors.negative,
  },
  icon: {
    width: '25px',
    height: '25px',
    filter: 'brightness(0) invert(1)',
  },
  table: {
    '& .MuiTableCell-sizeSmall': {
      paddingLeft: 0,
      paddingRight: 0,
    },
  },
  cell: {
    borderBottom: 'none',
  },
  actions: {
    justifyContent: 'space-between',
  },
  root: () => ({
    position: 'fixed',
    zIndex: 5,
    left: theme.dimensions.drawerWidthDesktop,
    transform: 'translateX(10%)',
    [theme.breakpoints.up('md')]: {
      left: theme.dimensions.drawerWidthDesktop,
      transform: 'translateX(20px)',
      bottom: theme.spacing(1.5),
    },
    [theme.breakpoints.down('md')]: {
      left: '50%',
      transform: 'translateX(-50%)',
      top: `calc(${theme.spacing(3)} + ${theme.dimensions.bottomBarHeight}px)`,
    },
  }),
}));

const DeviceAttributesCard = ({ deviceId, onClose }) => {
  const classes = useStyles();

  const device = useSelector((state) => state.devices.items[deviceId]);

  // function createData(name, calories, fat, carbs, protein) {
  //   return { name, calories, fat, carbs, protein };
  // }

  const t = useTranslation();

  const commonDeviceAttributes = useCommonDeviceAttributes(t);
  const defaultDeviceAttributes = useDefaultDeviceAttributes(t);
  const deviceAttributes = useDeviceAttributes(t);

  const definitions = { ...defaultDeviceAttributes, ...commonDeviceAttributes, ...deviceAttributes };

  const getAttributeName = (key) => {
    const definition = definitions[key];
    const name = definition ? definition.name : key;
    return name;
  };

  const rows = [];
  Object.keys(device.attributes).forEach((key) => {
    rows.push([getAttributeName(key), device.attributes[key]]);
  });

  // const t = useTranslation();

  // const devices = useSelector((state) => state.devices.items);
  // const replayDuration = useSelector((state) => state.replay.duration);
  // const defaultDeviceId = useSelector((state) => state.devices.selectedId);
  // const deviceIds = useSelector((state) => (
  //   state.reports.deviceIds.length
  //     ? state.reports.deviceIds : state.reports.deviceId
  //       ? [state.reports.deviceId] : defaultDeviceId
  //         ? [defaultDeviceId] : []
  // ));
  // const groupIds = useSelector((state) => state.reports.groupIds);

  // const distanceUnit = useAttributePreference('distanceUnit');
  // const speedUnit = useAttributePreference('speedUnit');
  // const volumeUnit = useAttributePreference('volumeUnit');
  // const hours12 = usePreference('twelveHourFormat');

  // const [columns, setColumns] = usePersistedState('summaryColumns', ['startTime', 'distance', 'averageSpeed']);
  // const [daily, setDaily] = useState(false);
  // const [items, setItems] = useState([]);
  // const [loading, setLoading] = useState(false);

  // const handleSubmit = useCatch(async ({ deviceIds, groupIds, from, to, type }) => {
  //   const query = new URLSearchParams({ from, to, daily });
  //   deviceIds.forEach((deviceId) => query.append('deviceId', deviceId));
  //   groupIds.forEach((groupId) => query.append('groupId', groupId));
  //   if (type === 'export') {
  //     window.location.assign(`/api/reports/summary/xlsx?${query.toString()}`);
  //   } else if (type === 'mail') {
  //     const response = await fetch(`/api/reports/summary/mail?${query.toString()}`);
  //     if (!response.ok) {
  //       throw Error(await response.text());
  //     }
  //   } else {
  //     setLoading(true);
  //     try {
  //       const response = await fetch(`/api/reports/summary?${query.toString()}`, {
  //         headers: { Accept: 'application/json' },
  //       });
  //       if (response.ok) {
  //         setItems(await response.json());
  //       } else {
  //         throw Error(await response.text());
  //       }
  //     } finally {
  //       setLoading(false);
  //     }
  //   }
  // });

  return (
    <div className={classes.root}>
      <Draggable
        handle={`.${classes.media}, .${classes.header}`}
      >
        <Card elevation={3} className={classes.card}>
          <div className={classes.header}>
            <Typography variant="body2" color="textSecondary">
              {`${device.name} Attributes`}
            </Typography>
            <IconButton
              size="small"
              onClick={onClose}
              onTouchStart={onClose}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
          <TableContainer component="div">
            <Table sx={{ minWidth: 400 }} size="small" aria-label="Device Attributes Table">
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row[0]}
                    sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                  >
                    <TableCell component="th" scope="row">
                      {row[0]}
                    </TableCell>
                    <TableCell align="right">{row[1]}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Draggable>
    </div>
  );
};

export default DeviceAttributesCard;
