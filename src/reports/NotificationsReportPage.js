import React, { useState } from 'react';
import {
  Table, TableHead, TableRow, TableCell, TableBody, IconButton,
} from '@mui/material';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import LocationSearchingIcon from '@mui/icons-material/LocationSearching';
import { formatTime } from '../common/util/formatter';
import ReportFilter from './components/ReportFilter';
import { prefixString, capitalizeString } from '../common/util/stringUtils';
import { useTranslation } from '../common/components/LocalizationProvider';
import PageLayout from '../common/components/PageLayout';
import ReportsMenu from './components/ReportsMenu';
import usePersistedState from '../common/util/usePersistedState';
import ColumnSelect from './components/ColumnSelect';
import { useCatch, useEffectAsync } from '../reactHelper';
import useReportStyles from './common/useReportStyles';
import TableShimmer from '../common/components/TableShimmer';
import { usePreference } from '../common/util/preferences';
import MapView from '../map/core/MapView';
import MapGeofence from '../map/MapGeofence';
import MapPositions from '../map/MapPositions';
import MapCamera from '../map/MapCamera';

const columnsArray = [
  ['type', 'sharedType'],
  ['eventTime', 'time'],
  ['notificators', 'notificationNotificators'],
  ['sentTo', 'users'],
  ['ack', 'ackWeb'],
  ['address', 'positionAddress'],
];
const columnsMap = new Map(columnsArray);

const NotificationsReportPage = () => {
  const classes = useReportStyles();
  const t = useTranslation();

  const hours12 = usePreference('twelveHourFormat');

  // const [allNotificatorTypes, setAllNotificatorTypes] = useState([['allNotificators', 'notificatorAll']]);
  // const [notificatorType, setNotificatorType] = useState(['allNotificators']);

  const [columns, setColumns] = usePersistedState('notificatorColumn', ['eventTime', 'notificators', 'sentTo']);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [position, setPosition] = useState(null);

  useEffectAsync(async () => {
    if (selectedItem) {
      const response = await fetch(`/api/positions?id=${selectedItem.positionId}`);
      if (response.ok) {
        const positions = await response.json();
        if (positions.length > 0) {
          setPosition(positions[0]);
        }
      } else {
        throw Error(await response.text());
      }
    } else {
      setPosition(null);
    }
  }, [selectedItem]);

  // useEffectAsync(async () => {
  //   const response = await fetch('/api/notifications/notificators');
  //   if (response.ok) {
  //     const types = await response.json();
  //     setAllNotificatorTypes([...allNotificatorTypes, ...types.map((it) => [it.type, prefixString('notificator', it.type)])]);
  //   } else {
  //     throw Error(await response.text());
  //   }
  // }, []);

  const handleSubmit = useCatch(async ({ deviceId, from, to }) => {
    // const query = new URLSearchParams({ deviceId, from, to });
    // notificatorType.forEach((it) => query.append('type', it));
    setLoading(true);
    try {
      const response = await fetch(`/api/events/list?deviceId=${deviceId}&from=${from}&to=${to}`);
      if (response.ok) {
        const fetchedItems = await response.json();
        const notifications = fetchedItems.filter((item) => item.attributes.sentBy);
        setItems(notifications);
      } else {
        throw Error(await response.text());
      }
    } finally {
      setLoading(false);
    }
  });

  const formatList = (prefix, value) => {
    if (value) {
      return value
        .split(/[, ]+/)
        .filter(Boolean)
        .map((it) => t(prefixString(prefix, it)))
        .join(', ');
    }
    return '';
  };

  const formatUserList = (value) => {
    if (value) {
      return value
        .split(/[, ]+/)
        .filter(Boolean)
        .map((it) => capitalizeString(it))
        .join(', ');
    }
    return '';
  };

  const formatValue = (item, key) => {
    switch (key) {
      case 'eventTime':
        return formatTime(item[key], 'seconds', hours12);
      case 'type':
        return t(prefixString('event', item[key]));
      case 'notificators':
        return formatList('notificator', item.attributes.sentBy);
      case 'sentTo':
        return formatUserList(item.attributes.sentTo);
      case 'address':
        return item.attributes.address;
      case 'ack':
        return capitalizeString(item.attributes.ackWeb);
      default:
        return 'No Item';
    }
  };

  return (
    <PageLayout menu={<ReportsMenu />} breadcrumbs={['reportTitle', 'reportEvents']}>
      <div className={classes.container}>
        {selectedItem && (
          <div className={classes.containerMap}>
            <MapView>
              <MapGeofence />
              {position && <MapPositions positions={[position]} titleField="fixTime" />}
            </MapView>
            {position && <MapCamera latitude={position.latitude} longitude={position.longitude} />}
          </div>
        )}
        <div className={classes.containerMain}>
          <div className={classes.header}>
            <ReportFilter handleSubmit={handleSubmit} showOnly>
              <ColumnSelect columns={columns} setColumns={setColumns} columnsArray={columnsArray} />
            </ReportFilter>
          </div>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell className={classes.columnAction} />
                {columns.map((key) => (<TableCell key={key}>{t(columnsMap.get(key))}</TableCell>))}
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading ? items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className={classes.columnAction} padding="none">
                    {item.positionId ? selectedItem === item ? (
                      <IconButton size="small" onClick={() => setSelectedItem(null)}>
                        <GpsFixedIcon fontSize="small" />
                      </IconButton>
                    ) : (
                      <IconButton size="small" onClick={() => setSelectedItem(item)}>
                        <LocationSearchingIcon fontSize="small" />
                      </IconButton>
                    ) : ''}
                  </TableCell>
                  {columns.map((key) => (
                    <TableCell key={key}>
                      {formatValue(item, key)}
                    </TableCell>
                  ))}
                </TableRow>
              )) : (<TableShimmer columns={columns.length + 1} />)}
            </TableBody>
          </Table>
        </div>
      </div>
    </PageLayout>
  );
};

export default NotificationsReportPage;
