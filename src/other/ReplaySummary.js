import React, { useState, useEffect } from 'react';
import moment from 'moment';
import { useSelector } from 'react-redux';
import Draggable from 'react-draggable';
import {
  FormControl, InputLabel, Select, MenuItem, Table, TableHead, TableRow, TableBody, TableCell, Card,
} from '@mui/material';
import makeStyles from '@mui/styles/makeStyles';
import {
  formatDistance, formatHours, formatSpeed, formatVolume, formatTime,
} from '../common/util/formatter';
import ReportFilter from '../reports/components/ReportFilter';
import { useAttributePreference, usePreference } from '../common/util/preferences';
import { useTranslation } from '../common/components/LocalizationProvider';
import usePersistedState from '../common/util/usePersistedState';
import ColumnSelect from '../reports/components/ColumnSelect';
import { useCatch } from '../reactHelper';
import useReportStyles from '../reports/common/useReportStyles';
import TableShimmer from '../common/components/TableShimmer';

const useStyles = makeStyles((theme) => ({
  root: () => ({
    position: 'fixed',
    zIndex: 5,
    left: '10px ',
    [theme.breakpoints.up('md')]: {
      left: theme.spacing(2),
      bottom: theme.spacing(3),
    },
    [theme.breakpoints.down('md')]: {
      left: theme.spacing(3),
      bottom: `calc(${theme.spacing(3)} + ${theme.dimensions.bottomBarHeight}px)`,
    },
    // transform: 'translateX(-50%)',
  }),
}));

const columnsArray = [
  ['startTime', 'reportStartDate'],
  ['distance', 'sharedDistance'],
  ['startOdometer', 'reportStartOdometer'],
  ['endOdometer', 'reportEndOdometer'],
  ['averageSpeed', 'reportAverageSpeed'],
  ['maxSpeed', 'reportMaximumSpeed'],
  ['engineHours', 'reportEngineHours'],
  ['spentFuel', 'reportSpentFuel'],
];
const columnsMap = new Map(columnsArray);

const ReplaySummary = () => {
  const classes = useReportStyles();
  const cardStyles = useStyles();
  const t = useTranslation();

  const devices = useSelector((state) => state.devices.items);
  const replayDuration = useSelector((state) => state.replay.duration);
  const defaultDeviceId = useSelector((state) => state.devices.selectedId);
  const deviceIds = useSelector((state) => (
    state.reports.deviceIds.length
      ? state.reports.deviceIds : state.reports.deviceId
        ? [state.reports.deviceId] : defaultDeviceId
          ? [defaultDeviceId] : []
  ));
  const groupIds = useSelector((state) => state.reports.groupIds);

  const distanceUnit = useAttributePreference('distanceUnit');
  const speedUnit = useAttributePreference('speedUnit');
  const volumeUnit = useAttributePreference('volumeUnit');
  const hours12 = usePreference('twelveHourFormat');

  const [columns, setColumns] = usePersistedState('summaryColumns', ['startTime', 'distance', 'averageSpeed']);
  const [daily, setDaily] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = useCatch(async ({ deviceIds, groupIds, from, to, type }) => {
    const query = new URLSearchParams({ from, to, daily });
    deviceIds.forEach((deviceId) => query.append('deviceId', deviceId));
    groupIds.forEach((groupId) => query.append('groupId', groupId));
    if (type === 'export') {
      window.location.assign(`/api/reports/summary/xlsx?${query.toString()}`);
    } else if (type === 'mail') {
      const response = await fetch(`/api/reports/summary/mail?${query.toString()}`);
      if (!response.ok) {
        throw Error(await response.text());
      }
    } else {
      setLoading(true);
      try {
        const response = await fetch(`/api/reports/summary?${query.toString()}`, {
          headers: { Accept: 'application/json' },
        });
        if (response.ok) {
          setItems(await response.json());
        } else {
          throw Error(await response.text());
        }
      } finally {
        setLoading(false);
      }
    }
  });

  const formatValue = (item, key) => {
    switch (key) {
      case 'deviceId':
        return devices[item[key]].name;
      case 'startTime':
        return formatTime(item[key], 'date', hours12);
      case 'startOdometer':
      case 'endOdometer':
      case 'distance':
        return formatDistance(item[key], distanceUnit, t);
      case 'averageSpeed':
      case 'maxSpeed':
        return formatSpeed(item[key], speedUnit, t);
      case 'engineHours':
        return formatHours(item[key]);
      case 'spentFuel':
        return formatVolume(item[key], volumeUnit, t);
      default:
        return item[key];
    }
  };

  useEffect(() => {
    if (replayDuration === 'today') {
      const selectedFrom = moment().startOf('day');
      const selectedTo = moment().endOf('day');
      const type = 'json';
      handleSubmit({
        deviceIds,
        groupIds,
        from: selectedFrom.toISOString(),
        to: selectedTo.toISOString(),
        type,
      });
    }
  }, []);

  return (
    <div className={cardStyles.root}>
      <Draggable
        handle={`.${classes.media}, .${classes.header}`}
      >
        <Card elevation={3}>
          <div className={classes.header}>
            <ReportFilter handleSubmit={handleSubmit} multiDevice={replayDuration !== 'today'} includeGroups={replayDuration !== 'today'} showOnly={replayDuration === 'today'}>
              <div className={classes.filterItem}>
                <FormControl fullWidth>
                  <InputLabel>{t('sharedType')}</InputLabel>
                  <Select label={t('sharedType')} value={daily} onChange={(e) => setDaily(e.target.value)}>
                    <MenuItem value={false}>{t('reportSummary')}</MenuItem>
                    <MenuItem value>{t('reportDaily')}</MenuItem>
                  </Select>
                </FormControl>
              </div>
              <ColumnSelect columns={columns} setColumns={setColumns} columnsArray={columnsArray} />
            </ReportFilter>
          </div>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('sharedDevice')}</TableCell>
                {columns.map((key) => (<TableCell key={key}>{t(columnsMap.get(key))}</TableCell>))}
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading ? items.map((item) => (
                <TableRow key={(`${item.deviceId}_${Date.parse(item.startTime)}`)}>
                  <TableCell>{devices[item.deviceId].name}</TableCell>
                  {columns.map((key) => (
                    <TableCell key={key}>
                      {formatValue(item, key)}
                    </TableCell>
                  ))}
                </TableRow>
              )) : (<TableShimmer columns={columns.length + 1} />)}
            </TableBody>
          </Table>
        </Card>
      </Draggable>
    </div>
  );
};

export default ReplaySummary;
